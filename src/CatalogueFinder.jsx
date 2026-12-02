import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { fabricColours, occasions, productPath, storeName, unavailable } from '../shared/store.js';
import { formatPrice, whatsappLink } from './catalog.js';

const styles = {
  airy: ['swiss voile', 'swiss cotton', 'silk'], structured: ['damask', 'senator materials', 'brocade', 'atiku'],
  soft: ['cashmere', 'wool', 'silk'], colourful: ['ankara', 'adire', 'kampala'],
};

export default function FabricFinder({ fabrics, categories }) {
  const [results, setResults] = useState(null);
  const colours = [...new Set(fabrics.flatMap(fabricColours))].sort();
  const names = new Map(categories.map(({ id, name }) => [id, name]));

  function find(event) {
    event.preventDefault();
    const { occasion, colour, budget, order, style, description } = Object.fromEntries(new FormData(event.currentTarget));
    const query = description.trim().toLowerCase();
    const mentionedBudget = /(?:₦|ngn\s*)\s*([\d,]+)/.exec(query)?.[1]?.replaceAll(',', '');
    const priceLimit = Number(budget || mentionedBudget || 0) * 100;
    const words = query.split(/[^a-z]+/);
    const terms = [...colours, ...categories.map(({ name }) => name)].map((item) => item.toLowerCase())
      .filter((item) => words.includes(item) || (item.includes(' ') && query.includes(item)));
    const choices = fabrics.filter((fabric) => {
      const details = fabric.details || {};
      const category = names.get(fabric.categoryId)?.toLowerCase();
      const offered = fabricColours(fabric);
      const text = [fabric.name, category, fabric.description, ...offered, ...(fabric.tags || [])].join(' ').toLowerCase();
      return !unavailable(fabric) && (!colour || offered.includes(colour)) &&
        (!occasion || details.occasions?.includes(occasion)) &&
        (!priceLimit || (fabric.priceKobo != null && fabric.priceKobo <= priceLimit)) &&
        (!order || details.orderType === order || details.orderType === 'both') &&
        (!style || styles[style].includes(category)) &&
        (terms.length ? terms.every((term) => text.includes(term)) : !query || Boolean(mentionedBudget) ||
          words.some((term) => term.length >= 4 && text.includes(term)));
    }).slice(0, 4);
    const message = ['Hello ' + storeName + ', please help me find a fabric.', description.trim(), occasion && 'Occasion: ' + occasion,
      colour && 'Colour: ' + colour, budget && 'Budget: ₦' + budget, order && 'Order: ' + order].filter(Boolean).join('\n');
    setResults({ choices, message });
  }

  return <div className="finder-panel">
    <form className="editor-form" onSubmit={find}>
      <label>Describe what you need <input name="description" maxLength={220} placeholder="e.g. lace under ₦40,000" /></label>
      <div className="field-row"><label>Occasion <select name="occasion"><option value="">Any occasion</option>
        {occasions.map((occasion) => <option key={occasion}>{occasion}</option>)}</select></label>
        <label>Colour <select name="colour"><option value="">Any colour</option>
          {colours.map((colour) => <option key={colour}>{colour}</option>)}</select></label></div>
      <div className="field-row"><label>Budget (₦) <input name="budget" type="number" min="1" max="10000000" /></label>
        <label>Buying for <select name="order"><option value="">Any order</option><option value="retail">Myself or a group</option><option value="wholesale">Wholesale</option></select></label></div>
      <label>Feel or style <select name="style"><option value="">Any fabric</option><option value="airy">Light & airy</option>
        <option value="structured">Rich & structured</option><option value="soft">Soft & warm</option><option value="colourful">Bold & colourful</option></select></label>
      <button className="button button-primary" type="submit">Find matching fabrics</button>
    </form>
    {results && <div className="finder-results" aria-live="polite">
      {!!results.choices.length && <h3>Matches from the catalogue</h3>}
      {results.choices.length ? <ul>{results.choices.map((fabric) => <li key={fabric.id}>
        <a className="text-link" href={productPath(fabric)}>{fabric.name}</a> <small>{formatPrice(fabric.priceKobo)}</small>
      </li>)}</ul> : <p>There are no matches for all your choices. Try a wider search or ask the shop.</p>}
      <a className="text-link" href={whatsappLink(results.message)} target="_blank" rel="noreferrer">Ask on WhatsApp <ArrowUpRight size={15} aria-hidden="true" /></a>
    </div>}
  </div>;
}
