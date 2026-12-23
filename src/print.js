/** Prints one of: summary (one page about the child), report (every letter) or sheet (a page to write on). */
export const print = (what) => {
  document.body.dataset.print = what;
  window.print();
};
