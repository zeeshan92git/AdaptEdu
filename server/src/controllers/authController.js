const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LayoutState = require('../models/LayoutState');
const Event = require('../models/Event');
const Resource = require('../models/Resource');
const { evaluateOnLogin } = require('../services/ruleEngine');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, mode: user.mode },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, email, and a password of at least 6 characters are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Assign adaptive or static mode alternately to new students
    const studentCount = await User.countDocuments({ role: 'student' });
    const mode = studentCount % 2 === 0 ? 'adaptive' : 'static';

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'student',
      mode,
    });

    await LayoutState.create({ userId: user._id });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, mode: user.mode },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const previousActiveAt = user.lastActiveAt;
    const now = new Date();
    user.lastActiveAt = now;
    await user.save();

    let layoutState = await LayoutState.findOne({ userId: user._id });
    if (!layoutState) {
      layoutState = await LayoutState.create({ userId: user._id });
    }

    // Find last opened resource for potential Recap banner
    const lastOpenEvent = await Event.findOne({ userId: user._id, type: 'resource_open' }).sort({ createdAt: -1 });
    let lastResource = null;
    if (lastOpenEvent?.resourceId) {
      lastResource = await Resource.findById(lastOpenEvent.resourceId).lean();
    }

    const result = evaluateOnLogin({
      mode: user.mode,
      layoutState: layoutState.toObject(),
      lastActiveAt: previousActiveAt,
      now,
      lastResource,
    });

    if (result.changed) {
      Object.assign(layoutState, result.layoutState);
      await layoutState.save();
      await Event.create({
        userId: user._id,
        type: 'layout_change',
        topicId: result.layoutState.recap?.topicId || null,
        value: { trigger: 'login', reason: result.reason },
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, mode: user.mode },
    });
  } catch {
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

async function me(req, res) {
  return res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      mode: req.user.mode,
    },
  });
}

module.exports = { register, login, me };
