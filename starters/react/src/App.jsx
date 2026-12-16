import { useState } from 'react';
import { useWow } from 'wowjs/react';

export default function App() {
  useWow(); // once for the whole app
  const [count, setCount] = useState(9);
  return (
    <main>
      <header><h1>Scroll down</h1></header>
      <div className="cards">
        {Array.from({ length: count }, (_, i) => (
          <article key={i} className="card wow fadeInUp" data-wow-delay={`${(i % 3) * 0.1}s`}>Card {i + 1}</article>
        ))}
      </div>
      <p><button onClick={() => setCount(count + 3)}>Add cards</button></p>
      <div className="bar wow fill" data-wow-scrub />
      <h2 className="wow fadeInUp">That's it</h2>
    </main>
  );
}
