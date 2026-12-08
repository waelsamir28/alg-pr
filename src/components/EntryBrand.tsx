import pressBackdrop from '../assets/activation-press.jpg';

export function EntryBackdrop() {
  return (
    <div className="entry-art" aria-hidden="true">
      <img src={pressBackdrop} alt="" draggable={false} />
    </div>
  );
}

export function EntryWordmark() {
  return (
    <div className="entry-wordmark" dir="ltr" aria-label="ALG | PRINT">
      <span>ALG</span>
      <span className="entry-wordmark-line" aria-hidden="true" />
      <span>PRINT</span>
    </div>
  );
}

export function EntryCredits() {
  return (
    <span>
      برمجة ودعم فني : م / وائل الجمال | تليفون :{' '}
      <a href="tel:01222355769" dir="ltr">01222355769</a>
    </span>
  );
}