import React, { useRef, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import useFocusTrap from '../useFocusTrap';
import useScrollLock from '../useScrollLock';
import Portal from '../../components/ui/Portal/Portal';

const Dialog = ({ onClose, withEscape }) => {
  const ref = useRef(null);
  useFocusTrap(ref, true, withEscape ? { onEscape: onClose } : undefined);
  return (
    <div ref={ref} role="dialog" aria-label="Test dialog">
      <button type="button">First</button>
      <a href="#middle">Middle</a>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
};

const Harness = ({ withEscape = false }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button">Before</button>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && <Dialog withEscape={withEscape} onClose={() => setOpen(false)} />}
      <button type="button">After</button>
    </>
  );
};

describe('useFocusTrap', () => {
  test('moves focus in, cycles Tab and Shift+Tab, and restores focus to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);

    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Middle' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab(); // wraps
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    await user.tab({ shift: true }); // wraps back
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  test('calls onEscape and still restores focus', async () => {
    const user = userEvent.setup();
    render(<Harness withEscape />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });
});

describe('useFocusTrap — when the opener can no longer take focus back', () => {
  // The index overlay's case: the button that opens the dialog sits in
  // another overlay, which closes (goes inert, or hidden, or away) as the
  // dialog opens. `fallbackFocus` names where focus goes instead.
  const Sheet = ({ onClose, fallbackFocus, returnFocus }) => {
    const ref = useRef(null);
    useFocusTrap(ref, true, { onEscape: onClose, fallbackFocus, returnFocus });
    return (
      <div ref={ref} role="dialog" aria-label="Sheet">
        <button type="button" onClick={onClose}>
          Close sheet
        </button>
      </div>
    );
  };

  const Shell = ({ fallback = 'ref', returnFocus, overlayCloses = 'inert', menuInert = false, onResolve }) => {
    const menuRef = useRef(null);
    const [overlayOpen, setOverlayOpen] = useState(true);
    const [sheetOpen, setSheetOpen] = useState(false);
    const fallbackFocus =
      fallback === 'ref'
        ? menuRef
        : fallback === 'function'
          ? () => {
              if (onResolve) onResolve();
              return menuRef.current;
            }
          : undefined;
    const closed = !overlayOpen;
    return (
      <>
        <div inert={menuInert ? '' : undefined}>
          <button type="button" ref={menuRef}>
            Menu
          </button>
        </div>
        {(overlayCloses !== 'removed' || !closed) && (
          <div inert={closed && overlayCloses === 'inert' ? '' : undefined} hidden={closed && overlayCloses === 'hidden'}>
            <button
              type="button"
              onClick={() => {
                if (overlayCloses !== 'stays') setOverlayOpen(false);
                setSheetOpen(true);
              }}
            >
              Start a project
            </button>
          </div>
        )}
        {sheetOpen && <Sheet onClose={() => setSheetOpen(false)} fallbackFocus={fallbackFocus} returnFocus={returnFocus} />}
      </>
    );
  };

  const openAndEscape = async (ui) => {
    const user = userEvent.setup();
    render(ui);
    await user.click(screen.getByRole('button', { name: 'Start a project' }));
    expect(screen.getByRole('button', { name: 'Close sheet' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  };

  test.each(['inert', 'hidden', 'removed'])('the opener’s overlay closed (%s): focus goes to fallbackFocus', async (how) => {
    await openAndEscape(<Shell overlayCloses={how} />);
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('a function is resolved when the trap closes, not when it opens', async () => {
    const onResolve = jest.fn();
    const user = userEvent.setup();
    render(<Shell fallback="function" onResolve={onResolve} />);
    await user.click(screen.getByRole('button', { name: 'Start a project' }));
    expect(onResolve).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onResolve).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('an opener that can still take focus keeps it: the fallback is not used', async () => {
    await openAndEscape(<Shell overlayCloses="stays" />);
    expect(screen.getByRole('button', { name: 'Start a project' })).toHaveFocus();
  });

  test('without a fallback, focus is left alone, as before', async () => {
    await openAndEscape(<Shell fallback="none" />);
    expect(document.body).toHaveFocus();
  });

  test('returnFocus: false skips the fallback too', async () => {
    await openAndEscape(<Shell returnFocus={false} />);
    expect(screen.getByRole('button', { name: 'Menu' })).not.toHaveFocus();
  });

  test('a fallback that cannot take focus either is not forced (inert)', async () => {
    await openAndEscape(<Shell menuInert />);
    expect(screen.getByRole('button', { name: 'Menu' })).not.toHaveFocus();
  });
});

describe('Portal + useFocusTrap', () => {
  const PortalDialog = ({ onClose }) => {
    const ref = useRef(null);
    useFocusTrap(ref, true, { onEscape: onClose });
    return (
      <Portal tone="dark">
        <div ref={ref} role="dialog" aria-label="Portal dialog">
          <button type="button">Inside</button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </Portal>
    );
  };
  const Host = () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open portal
        </button>
        {open && <PortalDialog onClose={() => setOpen(false)} />}
      </>
    );
  };

  test('the dialog is in body > .ia[data-tone], takes focus, and gives it back', async () => {
    const user = userEvent.setup();
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'Open portal' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Portal dialog' });
    expect(dialog.parentElement).toHaveClass('ia');
    expect(dialog.parentElement).toHaveAttribute('data-tone', 'dark');
    expect(dialog.parentElement.parentElement).toBe(document.body);
    expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('[data-ia-portal]')).toBeNull();
    expect(opener).toHaveFocus();
  });
});

describe('Portal under StrictMode', () => {
  // As LeadModal: the component that owns the trap stays mounted while
  // closed (it renders nothing), so on opening only the Portal and what is
  // inside it are new, and only they get StrictMode's development unmount
  // and remount. The trap does not run again after it.
  const Sheet = ({ open, onClose }) => {
    const ref = useRef(null);
    const titleRef = useRef(null);
    useFocusTrap(ref, open, { initialFocus: titleRef, onEscape: onClose });
    if (!open) return null;
    return (
      <Portal>
        <div ref={ref} role="dialog" aria-labelledby="strict-sheet-title">
          <h2 id="strict-sheet-title" ref={titleRef} tabIndex={-1}>
            Strict sheet
          </h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </Portal>
    );
  };
  const Host = () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open sheet
        </button>
        <Sheet open={open} onClose={() => setOpen(false)} />
      </>
    );
  };

  test('the container stays attached through the remount: focus stays inside; one container, removed on close', async () => {
    const user = userEvent.setup();
    render(
      <React.StrictMode>
        <Host />
      </React.StrictMode>
    );
    const opener = screen.getByRole('button', { name: 'Open sheet' });
    await user.click(opener);
    expect(screen.getByRole('heading', { name: 'Strict sheet' })).toHaveFocus();
    expect(document.querySelectorAll('[data-ia-portal]')).toHaveLength(1);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('[data-ia-portal]')).toBeNull();
    expect(opener).toHaveFocus();
  });
});

describe('useScrollLock', () => {
  const Lock = ({ on }) => {
    useScrollLock(on);
    return null;
  };

  test('fixes the body at the offset and puts everything back on release', () => {
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 420 });
    document.body.style.overflow = 'auto';

    const { rerender } = render(<Lock on />);
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-420px');
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<Lock on={false} />);
    expect(document.body.style.position).toBe('');
    expect(document.body.style.top).toBe('');
    expect(document.body.style.overflow).toBe('auto');
    expect(scrollTo).toHaveBeenCalledWith({ top: 420, left: 0, behavior: 'instant' });
    scrollTo.mockRestore();
  });

  test('two overlays lock once and release once, when the last closes', () => {
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = render(
      <>
        <Lock on />
        <Lock on />
      </>
    );
    rerender(
      <>
        <Lock on />
        <Lock on={false} />
      </>
    );
    expect(document.body.style.position).toBe('fixed');
    rerender(
      <>
        <Lock on={false} />
        <Lock on={false} />
      </>
    );
    expect(document.body.style.position).toBe('');
    // Released once: one instant restore. (The only other call is the same
    // offset handed to ScrollTrigger's scroll function, which moves nothing.)
    const restores = scrollTo.mock.calls.filter(([arg]) => arg && typeof arg === 'object' && arg.behavior === 'instant');
    expect(restores).toHaveLength(1);
    scrollTo.mock.calls
      .filter(([arg]) => typeof arg === 'number')
      .forEach(([, y]) => expect(y).toBe(restores[0][0].top));
    scrollTo.mockRestore();
  });

  test('the restored offset is handed to ScrollTrigger, so its next refresh keeps it (prompt 10)', () => {
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const scrollFunc = jest.fn();
    const { ScrollTrigger } = jest.requireActual('../../motion/gsapSetup');
    const getScrollFunc = jest.spyOn(ScrollTrigger, 'getScrollFunc').mockReturnValue(scrollFunc);
    const { rerender } = render(<Lock on />);
    rerender(<Lock on={false} />);
    expect(getScrollFunc).toHaveBeenCalledWith(window);
    expect(scrollFunc).toHaveBeenCalledWith(window.scrollY);
    getScrollFunc.mockRestore();
    scrollTo.mockRestore();
  });

  test('does not replay the offset onto a different route', () => {
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.history.replaceState(null, '', '/about');
    const { rerender } = render(<Lock on />);
    window.history.replaceState(null, '', '/contact');
    rerender(<Lock on={false} />);
    expect(document.body.style.position).toBe('');
    expect(scrollTo).not.toHaveBeenCalled();
    window.history.replaceState(null, '', '/');
    scrollTo.mockRestore();
  });
});
