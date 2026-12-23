import { Bands } from './Land.jsx';

export const Field = ({ view, pen, label, plain, children }) => (
  <svg className="field writing" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={label} {...pen}>
    <Bands {...view} line={view.h / 262} scenic={!plain} />
    {children}
  </svg>
);
