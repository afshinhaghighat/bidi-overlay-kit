import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { Menu, MenuItem, MenuList, MenuTrigger } from '../src';

afterEach(cleanup);

function Fixture({ dir, onSelect }: { dir: 'ltr' | 'rtl'; onSelect?: (v: string) => void }) {
  return (
    <div dir={dir}>
      <button>before</button>
      <Menu>
        <MenuTrigger>File</MenuTrigger>
        <MenuList>
          <MenuItem onSelect={() => onSelect?.('new')}>New</MenuItem>
          <MenuItem onSelect={() => onSelect?.('open')}>Open</MenuItem>
          <Menu>
            <MenuTrigger>Share</MenuTrigger>
            <MenuList>
              <MenuItem onSelect={() => onSelect?.('email')}>Email</MenuItem>
              <MenuItem onSelect={() => onSelect?.('link')}>Copy link</MenuItem>
            </MenuList>
          </Menu>
          <MenuItem disabled>Disabled</MenuItem>
          <MenuItem onSelect={() => onSelect?.('exit')}>Exit</MenuItem>
        </MenuList>
      </Menu>
      <button>after</button>
    </div>
  );
}

const trigger = () => screen.getByRole('button', { name: 'File' });
const item = (name: string) => screen.getByRole('menuitem', { name });

describe('Menu keyboard model', () => {
  it('opens with ArrowDown and focuses the first item', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(item('New')).toHaveFocus());
  });

  it('opens with ArrowUp and focuses the last item', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    trigger().focus();
    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(item('Exit')).toHaveFocus());
  });

  it('moves with arrows, wraps, skips disabled items and supports Home/End', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await waitFor(() => expect(item('New')).toHaveFocus());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(item('Exit')).toHaveFocus(); // "Disabled" skipped
    await user.keyboard('{ArrowDown}');
    expect(item('New')).toHaveFocus(); // wrapped
    await user.keyboard('{End}');
    expect(item('Exit')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(item('New')).toHaveFocus();
  });

  it('type-ahead focuses the matching item', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await waitFor(() => expect(item('New')).toHaveFocus());
    await user.keyboard('e');
    expect(item('Exit')).toHaveFocus();
  });

  it('Escape closes and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('Tab closes the whole tree and moves on to the next tabbable after the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await waitFor(() => expect(item('New')).toHaveFocus());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
    await waitFor(() => expect(item('Email')).toHaveFocus());
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  it('Shift+Tab moves to the tabbable before the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'before' })).toHaveFocus();
  });

  it('selecting an item calls onSelect, closes and refocuses the trigger', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Fixture dir="ltr" onSelect={onSelect} />);
    await user.click(trigger());
    await user.click(item('Open'));
    expect(onSelect).toHaveBeenCalledWith('open');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('preventDefault in onSelect keeps the menu open', async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger>Menu</MenuTrigger>
        <MenuList>
          <MenuItem onSelect={(e) => e.preventDefault()}>Stay</MenuItem>
        </MenuList>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(item('Stay'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('pointer-down outside closes the menu', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('Direction-aware submenus', () => {
  it('LTR: ArrowRight opens the submenu, ArrowLeft closes it', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Share')).toHaveFocus();
    await user.keyboard('{ArrowLeft}'); // inline-start does nothing at the root
    expect(item('Share')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(item('Email')).toHaveFocus());
    expect(item('Share')).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(item('Share')).toHaveFocus();
    expect(screen.queryByRole('menuitem', { name: 'Email' })).toBeNull();
  });

  it('RTL: ArrowLeft opens the submenu, ArrowRight closes it', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="rtl" />);
    await user.click(trigger());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.keyboard('{ArrowRight}'); // inline-end in LTR, but this menu is RTL
    expect(screen.queryByRole('menuitem', { name: 'Email' })).toBeNull();
    await user.keyboard('{ArrowLeft}');
    await waitFor(() => expect(item('Email')).toHaveFocus());
    await user.keyboard('{ArrowRight}');
    expect(item('Share')).toHaveFocus();
    expect(screen.queryByRole('menuitem', { name: 'Email' })).toBeNull();
  });

  it('Escape in a submenu closes only that level', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await waitFor(() => expect(item('Email')).toHaveFocus());
    await user.keyboard('{Escape}');
    expect(item('Share')).toHaveFocus();
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('copies the trigger direction onto the portaled list and mirrors the physical placement', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Fixture dir="ltr" />);
    await user.click(trigger());
    let menu = screen.getByRole('menu');
    expect(menu).toHaveAttribute('dir', 'ltr');
    expect(menu).toHaveAttribute('data-placement', 'block-end-start');
    expect(menu).toHaveAttribute('data-physical-placement', 'bottom-start');
    expect(menu.parentElement).toBe(document.body); // portaled

    rerender(<Fixture dir="rtl" />);
    await waitFor(() => expect(screen.getByRole('menu')).toHaveAttribute('dir', 'rtl'));
    menu = screen.getByRole('menu');
    expect(menu).toHaveAttribute('data-placement', 'block-end-start');
    expect(menu).toHaveAttribute('data-physical-placement', 'bottom-end');
  });

  it('keeps items reachable after the trigger flips from LTR to RTL', async () => {
    const user = userEvent.setup();
    function Toggle() {
      const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
      return (
        <>
          <button onClick={() => setDir('rtl')}>flip</button>
          <Fixture dir={dir} />
        </>
      );
    }
    render(<Toggle />);
    await user.click(screen.getByRole('button', { name: 'flip' }));
    await user.click(trigger());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowLeft}');
    await waitFor(() => expect(item('Email')).toHaveFocus());
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens a submenu on hover after a short delay', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Fixture dir="ltr" />);
    await user.click(trigger());
    await user.hover(item('Share'));
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByRole('menuitem', { name: 'Email' })).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('ARIA wiring', () => {
  it('links trigger and list', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="ltr" />);
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger());
    const menu = screen.getByRole('menu');
    expect(trigger()).toHaveAttribute('aria-controls', menu.id);
    expect(menu).toHaveAttribute('aria-labelledby', trigger().id);
    expect(item('Disabled')).toHaveAttribute('aria-disabled', 'true');
  });
});
