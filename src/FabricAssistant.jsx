import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MessageCircle, Sparkles, X } from 'lucide-react';
import { storeName } from '../shared/store.js';
import { formatPrice, request, whatsappLink } from './catalog.js';
import { PageHeading } from './StoreInfo.jsx';

const examples = ['Lace for a wedding under ₦40,000', 'Show me blue fabrics', 'How can I order wholesale?'];
const support = whatsappLink('Hello ' + storeName + ', I’d like help choosing a fabric.');
const introduction = 'Ask about fabric types, colours, occasions or budgets. The assistant searches the ' + storeName + ' catalogue.';

function FabricConversation({ floating = false }) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const history = useRef(null);
  const latestTurn = useRef(null);

  useEffect(() => {
    if (floating && latestTurn.current) history.current.scrollTop = latestTurn.current.offsetTop;
  }, [floating, turns]);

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

  return <section className="panel assistant-panel" aria-label="Fabric conversation">
      <div className="assistant-history" ref={history} tabIndex={floating && turns.length ? 0 : undefined}>
        {!turns.length && <div className="assistant-examples" aria-label="Example questions">{examples.map((question) =>
          <button key={question} className="button button-outline" type="button" disabled={pending} onClick={() => ask(question)}>{question}</button>
        )}</div>}
        <div className="assistant-conversation" aria-live="polite">
          {turns.map(({ question, mode, answer, products }, index) => <article className="assistant-turn"
            key={index} ref={index === turns.length - 1 ? latestTurn : undefined}>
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
  </section>;
}

export function FloatingFabricAssistant() {
  const dialog = useRef(null);
  const [started, setStarted] = useState(false);

  function openAssistant() {
    setStarted(true);
    dialog.current.showModal();
  }

  return <>
    <button className="button button-primary assistant-launcher" type="button" aria-label="Open fabric assistant"
      aria-haspopup="dialog" aria-controls="floating-assistant" onClick={openAssistant}>
      <MessageCircle size={25} aria-hidden="true" />
    </button>
    <dialog className="assistant-dialog" id="floating-assistant" ref={dialog}
      aria-labelledby="floating-assistant-title" aria-describedby="floating-assistant-description">
      <header className="assistant-dialog-header">
        <div>
          <h2 id="floating-assistant-title">Fabric assistant</h2>
          <p id="floating-assistant-description">{introduction}</p>
        </div>
        <button className="button button-outline assistant-close" type="button" aria-label="Close fabric assistant"
          onClick={() => dialog.current.close()}><X size={21} aria-hidden="true" /></button>
      </header>
      {started && <FabricConversation floating />}
    </dialog>
  </>;
}

export default function FabricAssistant() {
  return <div className="container inside-page">
    <PageHeading title="Fabric assistant">{introduction}</PageHeading>
    <div className="assistant-layout">
      <FabricConversation />
      <aside className="panel page-aside">
        <h2>Ask the shop</h2>
        <p>The shop confirms stock, prices, delivery and payments on WhatsApp.</p>
        <a className="text-link" href={support} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> Chat on WhatsApp</a>
        <a className="text-link" href="/wholesale">Wholesale enquiries <ArrowUpRight size={16} aria-hidden="true" /></a>
      </aside>
    </div>
  </div>;
}
