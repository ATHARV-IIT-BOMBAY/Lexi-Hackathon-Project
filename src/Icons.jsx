// Pictures on the buttons, for children who don't read yet.
const Icon = ({ children }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const horn = <path d="M4 9.5 H8 L13 5 V19 L8 14.5 H4 Z" fill="currentColor" />;
export const Speaker = () => (
  <Icon>
    {horn}
    <path d="M16.5 9 q2 3 0 6 M19.5 6.5 q4 5.5 0 11" />
  </Icon>
);
export const Muted = () => (
  <Icon>
    {horn}
    <path d="M17 9.5 l5 5 M22 9.5 l-5 5" />
  </Icon>
);
export const Eye = () => (
  <Icon>
    <path d="M2.5 12 C6 5.5 18 5.5 21.5 12 C18 18.5 6 18.5 2.5 12Z" />
    <circle cx="12" cy="12" r="2.6" fill="currentColor" />
  </Icon>
);
export const Undo = () => (
  <Icon>
    <path d="M8.5 5 L4 9.5 L8.5 14 M4.5 9.5 H14 a5 5 0 0 1 0 10 H9" />
  </Icon>
);
export const Skip = () => (
  <Icon>
    <path d="M5 5.5 L12 12 L5 18.5 M12.5 5.5 L19.5 12 L12.5 18.5" />
  </Icon>
);
export const Back = () => (
  <Icon>
    <path d="M14.5 5 L7.5 12 L14.5 19" />
  </Icon>
);
export const Pencil = () => (
  <Icon>
    <path d="M4.5 19.5 L6 14.5 L15.5 5 L19 8.5 L9.5 18 Z M13.5 7 L17 10.5" />
  </Icon>
);
export const Again = () => (
  <Icon>
    <path d="M19 12 a7 7 0 1 1 -2.2 -5.1 M19.5 3.5 V8 H15" />
  </Icon>
);
