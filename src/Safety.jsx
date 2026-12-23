import { Component } from 'react';

/** If a screen breaks, a grown-up can still take the writing out and carry on. */
export default class Safety extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  save() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([localStorage.getItem('lexi.v2') ?? ''], { type: 'application/json' }));
    a.download = 'lexi-everything.json';
    a.click();
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="paper gate">
        <h1>Lexi got stuck</h1>
        <p>The writing is still on this tablet.</p>
        <div className="row">
          <button className="go" onClick={() => location.reload()}>
            Open Lexi again
          </button>
          <button className="second" onClick={this.save}>
            Save a copy
          </button>
        </div>
      </main>
    );
  }
}
