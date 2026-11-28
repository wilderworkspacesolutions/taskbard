"""The Taskbard library: every milestone work.

Each entry: (shelf, display title, display author, title match, author match, year).
- title match / author match: case-insensitive substrings used to find the
  Project Gutenberg ebook in pg_catalog.csv. An int (or a list of ints, summed) in
  place of the title match pins exact PG ebook numbers.
- year: first publication of the text we count (for translations, the year of
  that translation). Everything must be 1930 or earlier, so it is public domain
  in the US as of 2026.

Collected milestones (sums of several works) are defined in COLLECTED.
"""

EPICS = "Epics and Myth"
PLAYS = "Plays"
NOVELS = "Novels"
POETRY = "Poetry"
IDEAS = "Philosophy and Essays"
SHORT = "Speeches and Short Works"
ANCIENT = "Ancient and Sacred Texts"

WORKS = [
    # Epics and Myth
    (EPICS, "The Iliad", "Homer (Samuel Butler translation)", "The Iliad", "Homer", 1898),
    (EPICS, "The Odyssey", "Homer (Samuel Butler translation)", "The Odyssey", "Homer", 1900),
    (EPICS, "The Aeneid", "Virgil (John Dryden translation)", "Aeneid", "Virgil", 1697),
    (EPICS, "Beowulf", "Anonymous (Francis Gummere translation)", "Beowulf", "Gummere", 1910),
    (EPICS, "The Divine Comedy", "Dante (Henry Wadsworth Longfellow translation)", 1004, "", 1867),
    (EPICS, "Paradise Lost", "John Milton", "Paradise Lost", "Milton", 1667),
    (EPICS, "Metamorphoses", "Ovid (Henry Riley translation)", [21765, 26073], "", 1851),
    (EPICS, "The Kalevala", "Elias Lonnrot (John Martin Crawford translation)", "Kalevala", "", 1888),
    (EPICS, "The Song of Roland", "Anonymous (C. K. Scott Moncrieff translation)", "Song of Roland", "", 1919),
    (EPICS, "The Nibelungenlied", "Anonymous (George Henry Needler translation)", "Nibelungenlied", "", 1904),
    (EPICS, "Le Morte d'Arthur, Volume 1", "Thomas Malory", "Morte d'Arthur: Volume 1", "Malory", 1485),
    (EPICS, "The Faerie Queene", "Edmund Spenser (J. C. Smith edition)", [70717, 72698], "", 1909),
    (EPICS, "The Argonautica", "Apollonius of Rhodes (R. C. Seaton translation)", "Argonautica", "Apollonius", 1912),
    (EPICS, "The Age of Fable", "Thomas Bulfinch", "Age of Fable", "Bulfinch", 1855),

    # Plays
    (PLAYS, "Hamlet", "William Shakespeare", "Hamlet", "Shakespeare", 1603),
    (PLAYS, "Macbeth", "William Shakespeare", "Macbeth", "Shakespeare", 1623),
    (PLAYS, "Romeo and Juliet", "William Shakespeare", "Romeo and Juliet", "Shakespeare", 1597),
    (PLAYS, "King Lear", "William Shakespeare", "King Lear", "Shakespeare", 1608),
    (PLAYS, "Othello", "William Shakespeare", "Othello", "Shakespeare", 1622),
    (PLAYS, "A Midsummer Night's Dream", "William Shakespeare", "Midsummer Night", "Shakespeare", 1600),
    (PLAYS, "The Tempest", "William Shakespeare", "The Tempest", "Shakespeare", 1623),
    (PLAYS, "The Theban Plays", "Sophocles (F. Storr translation)", "Oedipus", "Sophocles", 1912),
    (PLAYS, "The Oresteia (The House of Atreus)", "Aeschylus (E. D. A. Morshead translation)", "Agamemnon", "Aeschylus", 1881),
    (PLAYS, "Lysistrata", "Aristophanes (Jack Lindsay translation)", 7700, "", 1925),
    (PLAYS, "Doctor Faustus", "Christopher Marlowe", 779, "", 1604),
    (PLAYS, "Faust, Part 1", "Johann Wolfgang von Goethe (Bayard Taylor translation)", "Faust", "Goethe", 1870),
    (PLAYS, "Tartuffe", "Moliere (Curtis Hidden Page translation)", "Tartuffe", "Moli", 1908),
    (PLAYS, "A Doll's House", "Henrik Ibsen (R. Farquharson Sharp translation)", 2542, "", 1910),
    (PLAYS, "The Importance of Being Earnest", "Oscar Wilde", "Importance of Being Earnest", "Wilde", 1895),
    (PLAYS, "Cyrano de Bergerac", "Edmond Rostand (Gladys Thomas and Mary Guillemard translation)", "Cyrano de Bergerac", "Rostand", 1898),
    (PLAYS, "Pygmalion", "George Bernard Shaw", "Pygmalion", "Shaw", 1913),
    (PLAYS, "Plays by Anton Chekhov, Second Series (with The Cherry Orchard)", "Anton Chekhov (Julius West translation)", 7986, "", 1916),
    (PLAYS, "R.U.R.", "Karel Capek (Paul Selver translation)", "R.U.R.", "", 1923),

    # Novels
    (NOVELS, "Pride and Prejudice", "Jane Austen", "Pride and Prejudice", "Austen", 1813),
    (NOVELS, "Sense and Sensibility", "Jane Austen", "Sense and Sensibility", "Austen", 1811),
    (NOVELS, "Emma", "Jane Austen", "Emma", "Austen", 1815),
    (NOVELS, "Persuasion", "Jane Austen", "Persuasion", "Austen", 1817),
    (NOVELS, "Northanger Abbey", "Jane Austen", "Northanger Abbey", "Austen", 1817),
    (NOVELS, "Mansfield Park", "Jane Austen", "Mansfield Park", "Austen", 1814),
    (NOVELS, "A Christmas Carol", "Charles Dickens", 46, "", 1843),
    (NOVELS, "Oliver Twist", "Charles Dickens", "Oliver Twist", "Dickens", 1838),
    (NOVELS, "A Tale of Two Cities", "Charles Dickens", "Tale of Two Cities", "Dickens", 1859),
    (NOVELS, "Great Expectations", "Charles Dickens", "Great Expectations", "Dickens", 1861),
    (NOVELS, "David Copperfield", "Charles Dickens", "David Copperfield", "Dickens", 1850),
    (NOVELS, "Bleak House", "Charles Dickens", "Bleak House", "Dickens", 1853),
    (NOVELS, "Hard Times", "Charles Dickens", "Hard Times", "Dickens", 1854),
    (NOVELS, "The Pickwick Papers", "Charles Dickens", "Pickwick", "Dickens", 1837),
    (NOVELS, "Moby Dick", "Herman Melville", "Moby Dick", "Melville", 1851),
    (NOVELS, "Frankenstein", "Mary Shelley", "Frankenstein", "Shelley", 1818),
    (NOVELS, "Dracula", "Bram Stoker", "Dracula", "Stoker", 1897),
    (NOVELS, "Jane Eyre", "Charlotte Bronte", 1260, "", 1847),
    (NOVELS, "Wuthering Heights", "Emily Bronte", "Wuthering Heights", "Bront", 1847),
    (NOVELS, "Middlemarch", "George Eliot", "Middlemarch", "Eliot", 1872),
    (NOVELS, "Vanity Fair", "William Makepeace Thackeray", "Vanity Fair", "Thackeray", 1848),
    (NOVELS, "Tess of the d'Urbervilles", "Thomas Hardy", "Tess of the d'Urbervilles", "Hardy", 1891),
    (NOVELS, "The Picture of Dorian Gray", "Oscar Wilde", "Picture of Dorian Gray", "Wilde", 1890),
    (NOVELS, "Strange Case of Dr Jekyll and Mr Hyde", "Robert Louis Stevenson", "Jekyll", "Stevenson", 1886),
    (NOVELS, "Treasure Island", "Robert Louis Stevenson", "Treasure Island", "Stevenson", 1883),
    (NOVELS, "Alice's Adventures in Wonderland", "Lewis Carroll", "Alice's Adventures in Wonderland", "Carroll", 1865),
    (NOVELS, "Gulliver's Travels", "Jonathan Swift", 829, "", 1726),
    (NOVELS, "Robinson Crusoe", "Daniel Defoe", 521, "", 1719),
    (NOVELS, "Heart of Darkness", "Joseph Conrad", "Heart of Darkness", "Conrad", 1899),
    (NOVELS, "The Time Machine", "H. G. Wells", "The Time Machine", "Wells", 1895),
    (NOVELS, "The War of the Worlds", "H. G. Wells", "War of the Worlds", "Wells", 1898),
    (NOVELS, "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", "Adventures of Sherlock Holmes", "Doyle", 1892),
    (NOVELS, "The Hound of the Baskervilles", "Arthur Conan Doyle", "Hound of the Baskervilles", "Doyle", 1902),
    (NOVELS, "The Adventures of Tom Sawyer", "Mark Twain", 74, "", 1876),
    (NOVELS, "Adventures of Huckleberry Finn", "Mark Twain", "Huckleberry Finn", "Twain", 1884),
    (NOVELS, "The Scarlet Letter", "Nathaniel Hawthorne", "Scarlet Letter", "Hawthorne", 1850),
    (NOVELS, "Little Women", "Louisa May Alcott", "Little Women", "Alcott", 1868),
    (NOVELS, "Uncle Tom's Cabin", "Harriet Beecher Stowe", "Uncle Tom's Cabin", "Stowe", 1852),
    (NOVELS, "The Call of the Wild", "Jack London", "Call of the Wild", "London", 1903),
    (NOVELS, "The Wonderful Wizard of Oz", "L. Frank Baum", "Wonderful Wizard of Oz", "Baum", 1900),
    (NOVELS, "Anne of Green Gables", "L. M. Montgomery", "Anne of Green Gables", "Montgomery", 1908),
    (NOVELS, "The Secret Garden", "Frances Hodgson Burnett", "Secret Garden", "Burnett", 1911),
    (NOVELS, "Peter Pan", "J. M. Barrie", "Peter Pan", "Barrie", 1911),
    (NOVELS, "The Jungle Book", "Rudyard Kipling", "Jungle Book", "Kipling", 1894),
    (NOVELS, "The Age of Innocence", "Edith Wharton", "Age of Innocence", "Wharton", 1920),
    (NOVELS, "The Great Gatsby", "F. Scott Fitzgerald", "Great Gatsby", "Fitzgerald", 1925),
    (NOVELS, "Mrs Dalloway", "Virginia Woolf", "Mrs. Dalloway", "Woolf", 1925),
    (NOVELS, "The Sun Also Rises", "Ernest Hemingway", "Sun Also Rises", "Hemingway", 1926),
    (NOVELS, "Ulysses", "James Joyce", "Ulysses", "Joyce", 1922),
    (NOVELS, "Dubliners", "James Joyce", "Dubliners", "Joyce", 1914),
    (NOVELS, "A Portrait of the Artist as a Young Man", "James Joyce", "Portrait of the Artist", "Joyce", 1916),
    (NOVELS, "Crime and Punishment", "Fyodor Dostoevsky (Constance Garnett translation)", "Crime and Punishment", "Dostoyevsky", 1914),
    (NOVELS, "The Brothers Karamazov", "Fyodor Dostoevsky (Constance Garnett translation)", "Brothers Karamazov", "Dostoyevsky", 1912),
    (NOVELS, "The Idiot", "Fyodor Dostoevsky (Eva Martin translation)", "The Idiot", "Dostoyevsky", 1915),
    (NOVELS, "Notes from the Underground", "Fyodor Dostoevsky", "Notes from the Underground", "Dostoyevsky", 1918),
    (NOVELS, "War and Peace", "Leo Tolstoy (Louise and Aylmer Maude translation)", "War and Peace", "Tolstoy", 1922),
    (NOVELS, "Anna Karenina", "Leo Tolstoy (Constance Garnett translation)", "Anna Karenina", "Tolstoy", 1901),
    (NOVELS, "Les Miserables", "Victor Hugo (Isabel Hapgood translation)", "Les Mis", "Hugo", 1887),
    (NOVELS, "Notre-Dame de Paris (The Hunchback)", "Victor Hugo (Isabel Hapgood translation)", "Notre-Dame", "Hugo", 1888),
    (NOVELS, "The Count of Monte Cristo", "Alexandre Dumas", "Count of Monte Cristo", "Dumas", 1846),
    (NOVELS, "The Three Musketeers", "Alexandre Dumas", "Three Musketeers", "Dumas", 1846),
    (NOVELS, "Twenty Thousand Leagues Under the Sea", "Jules Verne", "Twenty Thousand Leagues", "Verne", 1873),
    (NOVELS, "Around the World in Eighty Days", "Jules Verne", "Around the World in Eighty Days", "Verne", 1873),
    (NOVELS, "Madame Bovary", "Gustave Flaubert (Eleanor Marx-Aveling translation)", 2413, "", 1886),
    (NOVELS, "Candide", "Voltaire", "Candide", "Voltaire", 1759),
    (NOVELS, "Don Quixote", "Miguel de Cervantes (John Ormsby translation)", "Don Quixote", "Cervantes", 1885),
    (NOVELS, "The Mysterious Affair at Styles", "Agatha Christie", 863, "", 1920),
    (NOVELS, "Of Human Bondage", "W. Somerset Maugham", 351, "", 1915),
    (NOVELS, "Swann's Way", "Marcel Proust (C. K. Scott Moncrieff translation)", "Swann's Way", "Proust", 1922),

    # Poetry
    (POETRY, "The Raven", "Edgar Allan Poe", "The Raven", "Poe", 1845),
    (POETRY, "Shakespeare's Sonnets", "William Shakespeare", "Sonnets", "Shakespeare", 1609),
    (POETRY, "Leaves of Grass", "Walt Whitman", "Leaves of Grass", "Whitman", 1855),
    (POETRY, "The Canterbury Tales and Other Poems", "Geoffrey Chaucer", "Canterbury Tales", "Chaucer", 1400),
    (POETRY, "The Rime of the Ancient Mariner", "Samuel Taylor Coleridge", "Rime of the Ancient Mariner", "Coleridge", 1798),
    (POETRY, "The Waste Land", "T. S. Eliot", "Waste Land", "Eliot", 1922),
    (POETRY, "The Rubaiyat of Omar Khayyam", "Omar Khayyam (Edward FitzGerald translation)", "Rub", "FitzGerald", 1859),
    (POETRY, "Idylls of the King", "Alfred, Lord Tennyson", "Idylls of the King", "Tennyson", 1885),
    (POETRY, "Songs of Innocence and of Experience", "William Blake", "Songs of Innocence", "Blake", 1794),
    (POETRY, "Poems by Emily Dickinson, Series One", "Emily Dickinson", "Poems by Emily Dickinson", "Dickinson", 1890),
    (POETRY, "The Song of Hiawatha", "Henry Wadsworth Longfellow", "Song of Hiawatha", "Longfellow", 1855),
    (POETRY, "Goblin Market and Other Poems", "Christina Rossetti", "Goblin Market", "Rossetti", 1862),
    (POETRY, "Sonnets from the Portuguese", "Elizabeth Barrett Browning", "Sonnets from the Portuguese", "Browning", 1850),
    (POETRY, "Don Juan", "Lord Byron", "Don Juan", "Byron", 1824),
    (POETRY, "Gitanjali", "Rabindranath Tagore", "Gitanjali", "Tagore", 1912),
    (POETRY, "The Prophet", "Kahlil Gibran", "The Prophet", "Gibran", 1923),

    # Philosophy and Essays
    (IDEAS, "The Republic", "Plato (Benjamin Jowett translation)", "The Republic", "Plato", 1871),
    (IDEAS, "Meditations", "Marcus Aurelius (Meric Casaubon translation)", 2680, "", 1634),
    (IDEAS, "The Prince", "Niccolo Machiavelli (W. K. Marriott translation)", "The Prince", "Machiavelli", 1908),
    (IDEAS, "The Art of War", "Sun Tzu (Lionel Giles translation)", "Art of War", "Sunzi", 1910),
    (IDEAS, "The Tao Teh King", "Laozi (James Legge translation)", 216, "", 1891),
    (IDEAS, "The Analects", "Confucius (James Legge translation)", "Analects", "Confucius", 1861),
    (IDEAS, "Walden (with Civil Disobedience)", "Henry David Thoreau", "Walden", "Thoreau", 1854),
    (IDEAS, "Essays, First Series", "Ralph Waldo Emerson", "Essays", "Emerson", 1841),
    (IDEAS, "Thus Spake Zarathustra", "Friedrich Nietzsche (Thomas Common translation)", "Thus Spake Zarathustra", "Nietzsche", 1909),
    (IDEAS, "Beyond Good and Evil", "Friedrich Nietzsche (Helen Zimmern translation)", "Beyond Good and Evil", "Nietzsche", 1907),
    (IDEAS, "Leviathan", "Thomas Hobbes", "Leviathan", "Hobbes", 1651),
    (IDEAS, "Utopia", "Thomas More", "Utopia", "More, Thomas", 1516),
    (IDEAS, "On Liberty", "John Stuart Mill", "On Liberty", "Mill", 1859),
    (IDEAS, "On the Origin of Species", "Charles Darwin", "On the Origin of Species", "Darwin", 1859),
    (IDEAS, "The Wealth of Nations", "Adam Smith", "Wealth of Nations", "Smith, Adam", 1776),
    (IDEAS, "The Federalist Papers", "Alexander Hamilton, James Madison and John Jay", "Federalist Papers", "Hamilton", 1788),
    (IDEAS, "Common Sense", "Thomas Paine", "Common Sense", "Paine", 1776),
    (IDEAS, "A Vindication of the Rights of Woman", "Mary Wollstonecraft", 3420, "", 1792),
    (IDEAS, "Narrative of the Life of Frederick Douglass", "Frederick Douglass", "Narrative of the Life of Frederick Douglass", "Douglass", 1845),
    (IDEAS, "The Souls of Black Folk", "W. E. B. Du Bois", "Souls of Black Folk", "Du Bois", 1903),
    (IDEAS, "The Autobiography of Benjamin Franklin", "Benjamin Franklin", "Autobiography of Benjamin Franklin", "Franklin", 1791),
    (IDEAS, "The Confessions of Saint Augustine", "Augustine (Edward Pusey translation)", 3296, "", 1838),
    (IDEAS, "Democracy in America, Volume 1", "Alexis de Tocqueville (Henry Reeve translation)", "Democracy in America", "Tocqueville", 1835),

    # Speeches and Short Works
    (SHORT, "The Gettysburg Address", "Abraham Lincoln", "Gettysburg Address", "Lincoln", 1863),
    (SHORT, "The Declaration of Independence", "Thomas Jefferson and the Second Continental Congress", 1, "", 1776),
    (SHORT, "The Constitution of the United States", "The Constitutional Convention", 5, "", 1787),
    (SHORT, "The Communist Manifesto", "Karl Marx and Friedrich Engels (Samuel Moore translation)", "Communist Manifesto", "Marx", 1888),
    (SHORT, "A Modest Proposal", "Jonathan Swift", "Modest Proposal", "Swift", 1729),
    (SHORT, "The Yellow Wallpaper", "Charlotte Perkins Gilman", "Yellow Wallpaper", "Gilman", 1892),
    (SHORT, "The Legend of Sleepy Hollow", "Washington Irving", "Legend of Sleepy Hollow", "Irving", 1820),
    (SHORT, "Rip Van Winkle", "Washington Irving", "Rip Van Winkle", "Irving", 1819),
    (SHORT, "The Gift of the Magi", "O. Henry", "Gift of the Magi", "Henry", 1905),
    (SHORT, "The Happy Prince and Other Tales", "Oscar Wilde", "Happy Prince", "Wilde", 1888),
    (SHORT, "Civil Disobedience", "Henry David Thoreau", "Civil Disobedience", "Thoreau", 1849),

    # Ancient and Sacred Texts
    (ANCIENT, "The Epic of Gilgamesh (Old Babylonian version)", "Anonymous (Morris Jastrow and Albert Clay translation)", "Gilgamesh", "", 1920),
    (ANCIENT, "The Egyptian Book of the Dead", "Anonymous (E. A. Wallis Budge translation)", "Book of the Dead", "Budge", 1895),
    (ANCIENT, "The Bhagavad Gita (The Song Celestial)", "Anonymous (Edwin Arnold translation)", "Song Celestial", "", 1885),
    (ANCIENT, "The Dhammapada", "Anonymous (F. Max Muller translation)", 2017, "", 1881),
    (ANCIENT, "The Histories of Herodotus, Volume 1", "Herodotus (G. C. Macaulay translation)", 2707, "", 1890),
    (ANCIENT, "The King James Bible", "Various", 10, "", 1611),

    # Collected (single files that hold a whole body of work)
    ("Collected", "The Complete Works of William Shakespeare", "William Shakespeare", 100, "", 1623),
]

# Milestones made by adding up works above (by display title).
COLLECTED = [
    ("Collected", "The Complete Novels of Jane Austen", "Jane Austen",
     ["Pride and Prejudice", "Sense and Sensibility", "Emma", "Persuasion", "Northanger Abbey", "Mansfield Park"]),
    ("Collected", "The Dickens Shelf", "Charles Dickens",
     ["A Christmas Carol", "Oliver Twist", "A Tale of Two Cities", "Great Expectations", "David Copperfield", "Bleak House", "Hard Times", "The Pickwick Papers"]),
    ("Collected", "The Dostoevsky Shelf", "Fyodor Dostoevsky",
     ["Crime and Punishment", "The Brothers Karamazov", "The Idiot", "Notes from the Underground"]),
    ("Collected", "Homer, Complete", "Homer", ["The Iliad", "The Odyssey"]),
    ("Collected", "The Joyce Shelf", "James Joyce", ["Ulysses", "Dubliners", "A Portrait of the Artist as a Young Man"]),
]
