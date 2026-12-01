import { occasions, orderLabels, stockLabels } from '../shared/store.js';

const optionalNumber = (value) => value === '' ? null : Number(value);
const lines = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean);

export function detailsForm(details = {}) {
  return {
    ...details, colours: (details.colours || []).join(', '), photos: (details.photos || []).join('\n'),
    reviews: (details.reviews || []).map(({ name, quote, photo }) => [name, quote, photo].filter(Boolean).join(' | ')).join('\n'),
    wholesale: details.wholesalePriceKobo == null ? '' : String(details.wholesalePriceKobo / 100),
  };
}

export function detailsPayload(form, readPrice) {
  return {
    ...form, colours: form.colours.split(',').map((item) => item.trim()).filter(Boolean),
    photos: lines(form.photos), wholesalePriceKobo: readPrice(form.wholesale),
    minimum: optionalNumber(form.minimum ?? ''),
    availableQuantity: optionalNumber(form.availableQuantity ?? ''),
    reviews: lines(form.reviews).map((line) => {
      const [name, quote, photo] = line.split('|').map((item) => item.trim());
      return { name, quote, photo };
    }),
  };
}

export default function FabricDetailsEditor({ form, onChange }) {
  const change = ({ target }) => onChange({ ...form, [target.name]: target.type === 'checkbox' ? target.checked : target.value });
  return (
    <details className="editor-extras">
      <summary>Product page, inventory and wholesale details</summary>
      <div className="editor-form">
        <label>Available colours <input name="colours" value={form.colours} onChange={change} maxLength={630} placeholder="Gold, Ivory" /></label>
        <div className="field-row">
          <label>Composition <input name="composition" value={form.composition ?? ''} onChange={change} maxLength={100} /></label>
          <label>Width or measurements <input name="width" value={form.width ?? ''} onChange={change} maxLength={80} placeholder="e.g. 45 inches (114 cm)" /></label>
        </div>
        <div className="field-row">
          <label>Stock status <select name="stock" value={form.stock ?? ''} onChange={change}>
            <option value="">Confirm on enquiry</option>
            {Object.entries(stockLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select></label>
          <label>Quantity in stock <input name="availableQuantity" type="number" min="0" max="1000000" value={form.availableQuantity ?? ''} onChange={change} /></label>
        </div>
        <div className="field-row">
          <label>Order type <select name="orderType" value={form.orderType ?? ''} onChange={change}>
            <option value="">Confirm on enquiry</option>
            {Object.entries(orderLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select></label>
          <label>Minimum order quantity <input name="minimum" type="number" min="1" max="1000000" value={form.minimum ?? ''} onChange={change} /></label>
        </div>
        <label>Wholesale price (₦) <input name="wholesale" inputMode="decimal" value={form.wholesale} onChange={change} maxLength={12} />
          <small>Leave blank to confirm by enquiry.</small>
        </label>
        <fieldset><legend>Occasions</legend><div className="admin-choices">
          {occasions.map((occasion) => (
            <label className="checkbox-label" key={occasion}><input type="checkbox" checked={form.occasions?.includes(occasion) ?? false}
              onChange={({ target }) => onChange({ ...form, occasions: target.checked
                ? [...(form.occasions || []), occasion] : form.occasions.filter((item) => item !== occasion) })} /> {occasion}</label>
          ))}
        </div></fieldset>
        <label>Additional photo links <textarea name="photos" value={form.photos} onChange={change} rows={3} maxLength={2404} />
          <small>Up to four public HTTPS image links, one per line.</small>
        </label>
        <label>Product video link <input name="video" type="url" value={form.video ?? ''} onChange={change} maxLength={600} />
          <small>Use a public HTTPS video file or video page.</small>
        </label>
        <label>Approved customer reviews <textarea name="reviews" value={form.reviews} onChange={change} rows={3} maxLength={5100} />
          <small>One per line. Enter name | review | optional public photo link. Publish only with customer permission.</small>
        </label>
        <label className="checkbox-label"><input type="checkbox" name="featured" checked={form.featured ?? false} onChange={change} /> Feature in collections</label>
        <label className="checkbox-label"><input type="checkbox" name="bestSeller" checked={form.bestSeller ?? false} onChange={change} /> Show in best sellers</label>
      </div>
    </details>
  );
}
