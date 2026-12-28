import { Link } from 'react-router-dom';

export default function HelpPage() {
  return (
    <div className="stack help narrow">
      <div className="page-head"><div><h1>Help</h1><p className="subtle">How AdaptEdu works, in one page.</p></div></div>
      <section className="card"><h2>Your dashboard</h2>
        <ul>
          <li>The <strong>course path</strong> at the top shows all topics in order: a tick means completed.</li>
          <li><strong>Continue learning</strong> shows your next step: the next topic and its easiest unfinished resource.</li>
          <li><strong>Due soon</strong> lists upcoming quizzes. <strong>Progress overview</strong> shows how many resources you've finished per topic.</li>
          <li><strong>Focus topics</strong> lists topics where your last quiz score was below 60%.</li>
        </ul>
      </section>
      <section className="card"><h2>Studying a topic</h2>
        <ol>
          <li>Open a resource. It opens on its original website in a new tab.</li>
          <li>Press <strong>I finished this</strong> when you're done, and say whether it was helpful.</li>
          <li>Take the quiz to check what you learned. Each attempt favours questions you haven't seen, and unanswered questions count as incorrect. Every answer is explained after you submit.</li>
        </ol>
      </section>
      <section className="card"><h2>How AdaptEdu changes your layout (adaptive version)</h2>
        <ul>
          <li>Quiz score below 60%: the topic is added to Focus topics, which moves to the top of your dashboard.</li>
          <li>Quiz score of 80% or more: the topic is marked as completed and collapsed in Progress overview.</li>
          <li>Back after 7 or more days: a Welcome back recap lets you continue where you stopped.</li>
          <li>Every change shows a banner explaining why. Press <strong>Undo</strong> to restore the previous layout, or <strong>Keep</strong>.</li>
          <li><strong>Lock layout</strong> stops automatic changes. <strong>Reset layout</strong> returns to the default course order.</li>
        </ul>
        <p className="subtle" style={{ marginTop: 8 }}>In the static version the layout never changes automatically.</p>
      </section>
      <section className="card"><h2>Colours and theme</h2>
        <p>Each topic has its own colour, and your dashboard takes the colour of your next topic. The sun or moon button in the top bar switches between light and dark. Your choice is remembered on this device.</p>
      </section>
      <div><Link className="btn btn-primary" to="/dashboard">Back to dashboard</Link></div>
    </div>
  );
}
