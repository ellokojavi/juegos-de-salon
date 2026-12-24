level: patch

- **Undo in Sudoku gives the notes back**: a digit clears that number from the notes around it, and Undo took the digit back but left those notes empty. Now it writes them again.
- **Random games now test fifteen more engines** (docs/REPLAY.md): Dudo, Generala, Battleship, both Timelines, Tango, Queens, Paint Mines, Dominorama, Sudoku, Zip, Shinobi, Memorice, Agents and Double Up play thousands of games against their rules with every test run. They found the Sudoku one.
- **Page weight and dead code only go down** (D-656): a test stops a page from growing past its budget without a reason, and another one stops exports nobody uses. 22 of them are gone.
- **Two sessions can no longer reserve the same decision number**: from the same commit of `main`, git told both that the number was theirs (D-653, today).
