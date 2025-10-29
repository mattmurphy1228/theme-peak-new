if (!customElements.get('blog-component')) {
  customElements.define(
    'blog-component',
    class BlogComponent extends HTMLElement {
      constructor() {
        super();
        this.filters = null;
        this.cardsWrappers = null;
        this.activeFilterClass = 'blogs-cards__filter-item--active';
        this.activeCardsWrapperClass = 'blogs-cards__cards-wrapper--active';
      }

      connectedCallback() {
        // Ensure that content is loaded and then initialize the component
        this.filters = this.querySelectorAll('.blogs-cards__filter-item');
        this.cardsWrappers = this.querySelectorAll('.blogs-cards__cards-wrapper');
        
        if (this.filters.length && this.cardsWrappers.length) {
          this.init(); // Initialize only after all elements are loaded
        }
      }

      init() {
        this.addFilterClickListener();
      }

      addFilterClickListener() {
        this.filters.forEach((filter, index) => {
          filter.addEventListener('click', () => this.handleFilterClick(index));
        });
      }

      handleFilterClick(index) {
        // Remove active class from all filters and cards wrappers
        this.filters.forEach((filter) => filter.classList.remove(this.activeFilterClass));
        this.cardsWrappers.forEach((wrapper) => wrapper.classList.remove(this.activeCardsWrapperClass));

        // Add active class to the clicked filter and corresponding cards wrapper
        this.filters[index].classList.add(this.activeFilterClass);
        this.cardsWrappers[index].classList.add(this.activeCardsWrapperClass);
      }
    }
  );
}
