import { checkPokerLibrary } from "./setupCheck";

const libraryWorks = checkPokerLibrary();

export function App() {
  return (
    <main>
      <h1>Poker App</h1>
      <p>Setup is done. The poker rules come next.</p>
      <p>{libraryWorks ? "Poker library: working" : "Poker library: not working"}</p>
    </main>
  );
}
