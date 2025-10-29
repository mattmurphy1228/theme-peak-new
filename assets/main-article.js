(() => {
  const minELem = document.querySelector('.js-minutes');
  const contentElem = document.querySelector('.js-content');

  const calculateReadingTime = (articleContent) => {
    const wordsPerMinute = 200;
    const text = articleContent.trim();
    const wordCount = text.split(/\s+/).length;
    const readingTimeInMinutes = Math.ceil(wordCount / wordsPerMinute);

    return readingTimeInMinutes;
  };

  const main = () => {
    const readingTime = calculateReadingTime(contentElem.textContent);
    minELem.textContent = readingTime;
  };

  main();
})();
