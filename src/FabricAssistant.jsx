import { useState } from 'react';
import { ArrowUpRight, MessageCircle, Sparkles } from 'lucide-react';
import { formatPrice, request, whatsappLink } from './catalog.js';
import { PageHeading } from './StoreInfo.jsx';

const examples = ['Lace for a wedding under ₦40,000', 'Show me blue fabrics', 'How can I order wholesale?'];
const support = whatsappLink('Hello D’Fauzy Fabrics, I’d like help choosing a fabric.');

export default function FabricAssistant() {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function ask(value) {
    const question = value.trim();
    if (!question || pending) return;
    setPending(true);
    setError('');
    try {
      const reply = await request('fabric-assistant', {
        method: 'POST', data: { question, previous: turns.at(-1)?.question || '' },
        signal: AbortSignal.timeout(35_000),
      });
      setTurns((previous) => [...previous.slice(-9), { question, ...reply }]);
      setInput('');
    } catch (failure) {
      setInput(question);
      setError(failure.name === 'TimeoutError' ? 'The assistant took too long to respond. Please try again.' : failure.message);
    } finally { setPending(false); }
  }

  return <div className="container inside-page">
    <PageHeading title="Fabric assistant">Ask about fabric types, colours, occasions or budgets. The assistant searches D’Fauzy’s catalogue.</PageHeading>
    <div className="assistant-layout">
      <section className="panel assistant-panel" aria-label="Fabric conversation">
        {!turns.length && <div className="assistant-examples" aria-label="Example questions">{examples.map((question) =>
          <button key={question} className="button button-outline" type="button" disabled={pending} onClick={() => ask(question)}>{question}</button>
        )}</div>}
        <div className="assistant-conversation" aria-live="polite">
          {turns.map(({ question, mode, answer, products }, index) => <article className="assistant-turn" key={index}>
            <p className="assistant-question">{question}</p>
            <div className="assistant-reply">
              <span><Sparkles size={15} aria-hidden="true" /> {mode === 'ai' ? 'AI assistant' : 'Catalogue search'}</span>
              <p>{answer}</p>
              {products?.length > 0 && <ul className="assistant-products">{products.map(({ id, name, category, href, priceKobo, stock, unit }) =>
                <li key={id}><a className="text-link" href={href}>{name} <ArrowUpRight size={14} aria-hidden="true" /></a>
                  <small>{category && category + ' · '}{formatPrice(priceKobo)}{unit && priceKobo !== null && ' / ' + unit}{stock && ' · ' + stock}</small>
                </li>)}</ul>}
            </div>
          </article>)}
          {pending && <p role="status">Checking the catalogue…</p>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <form className="editor-form" onSubmit={(event) => { event.preventDefault(); ask(input); }}>
          <label>What fabric are you looking for?
            <textarea rows="2" maxLength="500" required value={input} onChange={({ target }) => setInput(target.value)}
              placeholder="e.g. Ankara in blue for an everyday outfit" />
          </label>
          <small>Describe the fabric you need. Keep personal and order details in WhatsApp.</small>
          <button className="button button-primary" type="submit" disabled={pending || !input.trim()}>{pending ? 'Searching…' : 'Ask the assistant'}</button>
        </form>
      </section>
      <aside className="panel page-aside">
        <h2>Ask the shop</h2>
        <p>The shop confirms stock, prices, delivery and payments on WhatsApp.</p>
        <a className="text-link" href={support} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> Chat on WhatsApp</a>
        <a className="text-link" href="/wholesale">Wholesale enquiries <ArrowUpRight size={16} aria-hidden="true" /></a>
      </aside>
    </div>
  </div>;
}
