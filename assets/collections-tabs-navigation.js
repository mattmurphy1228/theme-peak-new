
if (!customElements.get('collections-tabs-navigation-componenet')) {
  customElements.define(
    'collections-tabs-navigation-component',
    class CollectionsTabsNavigationComponent extends HTMLElement {
      constructor() {
        super();
        this.swipers = []; // Store Swiper instances
        document.addEventListener('DOMContentLoaded', () => {
          this.init();
        });
      }

      init(){
        this.handleTabsRendering();
        this.handleCardsContentRendering();
        this.initSwiper();
        this.setEqualHeightForRenderedContent();
        this.manageSwiper();
        // Add resize event listener to handle window size changes
        window.addEventListener('resize', () => {
          this.manageSwiper();
          this.setEqualHeightForRenderedContent();
        });
      }

      manageSwiper() {
        if (window.innerWidth <= 960) {
          this.initSwiper();
        } else {
          this.destroySwipers();
        }
      }

      initSwiper() {
        if (this.swipers.length > 0) return; // Prevent reinitialization

        const swiperContainers = this.querySelectorAll('.js-myswiper');      
        swiperContainers.forEach((swiperContainer) => {
          // eslint-disable-next-line no-undef
          const swiper = new Swiper(swiperContainer, {
            slidesPerView: 'auto',
            pagination: {
              el: swiperContainer.querySelector('.swiper-pagination'),
              dynamicBullets: true
            },
          });
          this.swipers.push(swiper); // Store the Swiper instance
        });
      }

      destroySwipers() {
        this.swipers.forEach((swiper) => {
          swiper.destroy(true, true);
        });
        this.swipers = []; // Clear the stored Swiper instances
      }

      setEqualHeightForRenderedContent() {
        const renderedContents = this.querySelectorAll('.collections-tabs-navigation__rendered-content');
        let maxHeight = 0;

        if (window.innerWidth > 960) {
          // Set heights to 'auto' for larger screens
          renderedContents.forEach((content) => {
            const element = content;
            element.style.height = 'auto';
          });
        } else {
          // Temporarily display all elements if hidden
          renderedContents.forEach((content) => {
            const element = content;
            element.style.height = ''
            element.closest('.collections-tabs-navigation__content-container').style.display = 'flex';
            element.style.display = 'flex';
          });

          // Calculate the max height
          renderedContents.forEach((content) => {
            const contentHeight = content.offsetHeight;
            if (contentHeight > maxHeight) {
              maxHeight = contentHeight;
            }
          });

          // Apply the max height to all rendered contents and restore visibility
          renderedContents.forEach((content) => {
            const element = content;
            element.style.height = `${maxHeight}px`;
            element.closest('.collections-tabs-navigation__content-container').style.display = '';
            element.style.display = '';
          });
        }
      }

      static toggleActiveClass(elements, activeIndex, activeClass) {
        elements.forEach((element, index) => {
          if (index === activeIndex) {
            element.classList.add(activeClass);
          } else {
            element.classList.remove(activeClass);
          }
        });
      }
    
      handleTabsRendering() {
        const tabs = this.querySelectorAll('.collections-tabs-navigation__tab');
        const tabContents = this.querySelectorAll('.collections-tabs-navigation__content-container');
        tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => {
            CollectionsTabsNavigationComponent.toggleActiveClass(tabs, index, 'collections-tabs-navigation__tab--active');
            CollectionsTabsNavigationComponent.toggleActiveClass(tabContents, index, 'collections-tabs-navigation__content-container--active');
          });
        });
      }
    
      handleCardsContentRendering() {
        const containers = this.querySelectorAll(".collections-tabs-navigation__content-container")
        containers.forEach((container) =>{
          const cards = container.querySelectorAll('.collections-tabs-navigation__card');
          cards.forEach((card, index) => {
            card.addEventListener('click', () => {
              const closestParent = card.closest('.collections-tabs-navigation__content-container');
              const renderContents = closestParent.querySelectorAll('.collections-tabs-navigation__rendered-content');
              CollectionsTabsNavigationComponent.toggleActiveClass(cards, index, 'collections-tabs-navigation__card--active');
              CollectionsTabsNavigationComponent.toggleActiveClass(renderContents, index, 'collections-tabs-navigation__rendered-content--active');
            });
          });
        })
       
      }
    }
  );
}
