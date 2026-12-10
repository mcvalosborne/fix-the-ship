/** Way out to the title screen from any game screen. Progress is kept. */
export function MainMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="exit-button" onClick={onClick}>
      <span aria-hidden="true">⌂</span> Main menu
    </button>
  );
}
