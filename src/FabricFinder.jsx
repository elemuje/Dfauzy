import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { whatsappLink } from './catalog.js';

const quizSteps = [
  { question: 'What is the occasion?',    options: ['Wedding / Event', 'Everyday Wear', 'Office / Corporate', 'Gift / Business'] },
  { question: 'Who is the fabric for?',   options: ['Women', 'Men', 'Both / Unisex', 'Not sure yet'] },
  { question: 'What feel do you prefer?', options: ['Light & Airy', 'Rich & Structured', 'Soft & Warm', 'Bold & Colourful'] },
];

const quizResults = {
  'Wedding / Event-Women-Light & Airy':             { fabric: 'Swiss Voile',       desc: 'Perfect for bridal and event attire — crisp, elegant, and effortlessly graceful.' },
  'Wedding / Event-Women-Rich & Structured':        { fabric: 'Lace',              desc: 'Classic and romantic. Our lace is the go-to for weddings and formal occasions.' },
  'Wedding / Event-Men-Rich & Structured':          { fabric: 'Senator Materials', desc: 'Tailored and commanding — the fabric of choice for men at events.' },
  'Wedding / Event-Men-Bold & Colourful':           { fabric: 'Ankara',            desc: 'Make a statement at any event with vivid Ankara prints.' },
  'Everyday Wear-Women-Light & Airy':               { fabric: 'Swiss Voile',       desc: 'Breathable and beautiful for daily wear in warm climates.' },
  'Everyday Wear-Women-Bold & Colourful':           { fabric: 'Ankara',            desc: 'Ankara brings everyday life to life with colour and culture.' },
  'Everyday Wear-Men-Rich & Structured':            { fabric: 'Damask',            desc: 'Structured and refined for everyday elegance.' },
  'Office / Corporate-Men-Rich & Structured':       { fabric: 'Senator Materials', desc: 'Sharp and professional — commands respect in any boardroom.' },
  'Office / Corporate-Women-Light & Airy':          { fabric: 'Swiss Voile',       desc: 'Professional, polished, and comfortable through long days.' },
  'Gift / Business-Both / Unisex-Bold & Colourful': { fabric: 'Ankara',            desc: 'A vibrant, thoughtful gift that celebrates heritage and style.' },
};

function getResult(answers) {
  const key = answers.join('-');
  if (quizResults[key]) return quizResults[key];
  const feel = answers[2];
  if (feel === 'Soft & Warm')       return { fabric: 'Cashmere', desc: 'Cloud-soft and luxurious — nothing beats cashmere for warmth and comfort.' };
  if (feel === 'Bold & Colourful')  return { fabric: 'Adire',    desc: 'Hand-influenced patterns with deep cultural roots — bold and unforgettable.' };
  if (feel === 'Rich & Structured') return { fabric: 'Damask',   desc: 'Woven texture and formal luxury — ideal for any structured look.' };
  return { fabric: 'Lace', desc: 'A timeless classic that works for almost any occasion.' };
}


export default function FabricFinder() {
  const [answers, setAnswers] = useState([]);
  const result = answers.length === quizSteps.length ? getResult(answers) : null;
  const current = quizSteps[answers.length];

  return (
    <section className="finder" id="fabric-finder">
      <div className="container finder-inner">
        <div>
          <p className="eyebrow">Fabric finder</p>
          <h2>Find your perfect fabric</h2>
          <p>Tell us the occasion and how you want the fabric to feel.</p>
        </div>
        <div className="finder-panel" aria-live="polite">
          {result ? (
            <>
              <h3>{result.fabric}</h3>
              <p>{result.desc}</p>
              <div className="actions">
                <a className="button button-light" href={whatsappLink('Hello D’fauzy Fabrics, I’m interested in ' + result.fabric + '.')} target="_blank" rel="noreferrer">
                  Enquire on WhatsApp <ArrowRight size={17} aria-hidden="true" />
                </a>
                <button className="button button-outline-light" onClick={() => setAnswers([])}>Start over</button>
              </div>
            </>
          ) : (
            <>
              <span className="eyebrow">Question {answers.length + 1} of {quizSteps.length}</span>
              <h3>{current.question}</h3>
              <div className="finder-options">
                {current.options.map((option) => (
                  <button key={option} className="button button-outline-light" onClick={() => setAnswers([...answers, option])}>
                    {option}
                  </button>
                ))}
              </div>
              {answers.length > 0 && <button className="text-button finder-back" onClick={() => setAnswers(answers.slice(0, -1))}>Previous question</button>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
