import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Popover, PopoverContent, PopoverTrigger } from '../src';

afterEach(cleanup);

function Fixture({ dir = 'ltr' as 'ltr' | 'rtl' }) {
  return (
    <div dir={dir}>
      <Popover placement="block-end-end">
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent aria-label="Details">
          <a href="#one">One</a>
          <a href="#two">Two</a>
        </PopoverContent>
      </Popover>
      <button>next</button>
    </div>
  );
}

describe('Popover', () => {
  it('opens on click, focuses the first tabbable and mirrors placement with direction', async () => {
    const user = userEvent.setup();
    render(<Fixture dir="rtl" />);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('dir', 'rtl');
    expect(dialog).toHaveAttribute('data-placement', 'block-end-end');
    expect(dialog).toHaveAttribute('data-physical-placement', 'bottom-start');
    await waitFor(() => expect(screen.getByRole('link', { name: 'One' })).toHaveFocus());
  });

  it('Escape closes and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Details' })).toHaveFocus();
  });

  it('Tab past the last element closes and continues after the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'One' })).toHaveFocus());
    await user.keyboard('{Tab}');
    expect(screen.getByRole('link', { name: 'Two' })).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'next' })).toHaveFocus();
  });

  it('Shift+Tab from the first element closes and refocuses the trigger', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'One' })).toHaveFocus());
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Details' })).toHaveFocus();
  });

  it('closes on outside pointer-down', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
