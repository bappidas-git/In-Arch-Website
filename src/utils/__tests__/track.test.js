import track, { contactChannel, contactSource, listenForContactClicks } from '../track';

describe('track (prompt 19, D-18)', () => {
  afterEach(() => {
    delete window.dataLayer;
    document.body.innerHTML = '';
  });

  it('does nothing, and does not throw, without a dataLayer', () => {
    expect(window.dataLayer).toBeUndefined();
    expect(() => track('lead_modal_open', { source: 'dock-cta' })).not.toThrow();
    expect(track('lead_modal_open', { source: 'dock-cta' })).toBe(false);
    expect(window.dataLayer).toBeUndefined();
  });

  it('ignores a dataLayer that is not an array', () => {
    window.dataLayer = { push: jest.fn() };
    expect(track('lead_modal_open', { source: 'dock-cta' })).toBe(false);
    expect(window.dataLayer.push).not.toHaveBeenCalled();
  });

  it('pushes { event, ...data } onto an existing dataLayer', () => {
    window.dataLayer = [];
    track('lead_submit_success', { source: 'home-hero', service_interest: 'Interior Design' });
    expect(window.dataLayer).toEqual([
      { event: 'lead_submit_success', source: 'home-hero', service_interest: 'Interior Design' },
    ]);
  });

  it('names the channel of a contact link', () => {
    expect(contactChannel('tel:+917292831128')).toBe('call');
    expect(contactChannel('https://wa.me/917292831128?text=Hello')).toBe('whatsapp');
    expect(contactChannel('mailto:studio@example.com')).toBe('email');
    expect(contactChannel('https://www.google.com/maps/search/?api=1&query=In-Arch')).toBe('directions');
    expect(contactChannel('/portfolio')).toBeNull();
    expect(contactChannel('https://assamdigital.com')).toBeNull();
    expect(contactChannel(null)).toBeNull();
  });

  it('takes the source from the nearest data-track-source, else the path', () => {
    document.body.innerHTML = `
      <footer data-track-source="footer"><a id="a" href="tel:+917292831128">Call</a></footer>
      <a id="b" href="tel:+917292831128">Call</a>`;
    expect(contactSource(document.getElementById('a'))).toBe('footer');
    expect(contactSource(document.getElementById('b'))).toBe(window.location.pathname);
  });

  it('counts a followed contact link once, and nothing else', () => {
    window.dataLayer = [];
    document.body.innerHTML = `
      <nav data-track-source="dock"><a id="wa" href="https://wa.me/917292831128?text=Hi"><span id="inner">WhatsApp</span></a></nav>
      <a id="page" href="/portfolio">Portfolio</a>`;
    const stop = listenForContactClicks(document);
    const block = (e) => e.preventDefault();
    document.addEventListener('click', block);
    document.getElementById('inner').click();
    document.getElementById('page').click();
    stop();
    document.getElementById('inner').click();
    document.removeEventListener('click', block);
    expect(window.dataLayer).toEqual([{ event: 'contact_click', channel: 'whatsapp', source: 'dock' }]);
  });
});
