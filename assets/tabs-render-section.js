if (!customElements.get('tabs-render-component')) {
  customElements.define(
    'tabs-render-component',
    class TabsRenderComponent extends HTMLElement {
      constructor() {
        super();
        this.current_tab = 0;
        //Togle between the two Main Tabs
        this.toggleTabsContent();

        //Click Card Render Content
        this.clickCardRender();

        //Scroll Behavior Handler
        this.scrollBehaviorHandler();
      }

      scrollBehaviorHandler() {
        this.querySelectorAll('.tab_content_container').forEach((tab_content_container) => {
          // Select all toggle buttons
          const toggleButtons = tab_content_container.querySelectorAll('.toggle_btn');
          // Select the choices container
          const choicesContainer = tab_content_container.querySelector('.choices');
          const choiceCards = tab_content_container.querySelectorAll('.choice_card');

          toggleButtons.forEach((button) => {
            button.addEventListener('click', function () {
              // Get the index of the clicked toggle button
              const index = parseInt(button.dataset.index);

              // Calculate the scroll position
              const cardWidth = choiceCards[0].offsetWidth;
              const scrollPosition = cardWidth * (index - 1);
              choiceCards[index - 1].click();
              // Scroll to the appropriate position
              choicesContainer.scrollTo({
                left: scrollPosition,
                behavior: 'smooth',
              });

              // Remove active class from all toggle buttons
              toggleButtons.forEach((btn) => btn.classList.remove('active_toggle'));
              // Add active class to the clicked toggle button
              button.classList.add('active_toggle');
            });
          });
        });
      }
      clickCardRender() {
        const adjustMaxHeight = (containerIndex) => {
          const container = this.querySelectorAll('.tab_content_container')[containerIndex];
          const renderedContainers = container.querySelectorAll('.main_content_rendered_container');

          let isInitiallyNone = false;

          if (container.style.display === 'none') {
            isInitiallyNone = true;
            container.style.display = 'flex';
          }

          // Temporarily show all containers for accurate height calculation
          renderedContainers.forEach((c) => {
            c.style.display = 'flex';
            c.style.height = 'auto';
          });

          // Calculate the max height
          let maxHeight = Math.max(...Array.from(renderedContainers).map((c) => c.offsetHeight));

          // Apply the max height to all containers and hide them except the first one
          renderedContainers.forEach((c, index) => {
            c.style.height = `${maxHeight}px`;
            if (index > 0) {
              c.style.display = 'none';
            }
          });

          if (isInitiallyNone) {
            container.style.display = 'none';
          }
        };

        const adjustAllMaxHeights = () => {
          adjustMaxHeight(0);
          adjustMaxHeight(1);
        };

        let cards_tab_1 = this.querySelectorAll('.tab_content_container')[0].querySelectorAll('.choice_card');
        let cards_tab_2 = this.querySelectorAll('.tab_content_container')[1].querySelectorAll('.choice_card');

        cards_tab_1.forEach((card, index) => {
          card.addEventListener('click', () => {
            // Change card Style
            cards_tab_1.forEach((c) => {
              c.classList.remove('active_card');
            });
            card.classList.add('active_card');

            this.querySelectorAll('.tab_content_container')[0]
              .querySelectorAll('.main_content_rendered_container')
              .forEach((c) => {
                c.style.display = 'none';
              });
            this.querySelectorAll('.tab_content_container')[0].querySelectorAll('.main_content_rendered_container')[
              index
            ].style.display = 'flex';

            // Get Each Card Data as attributes
            let collection_name = card.getAttribute('collection_name');
            let desc = card.getAttribute('collection_desc');

            // Get the title, Paragraph section and button of the render container
            let content_p = this.querySelectorAll('.tab_content_container')[0].querySelector('.content_p');
            let title_block = this.querySelectorAll('.tab_content_container')[0].querySelector('.content_title');

            title_block.innerHTML = collection_name;
            content_p.innerHTML = new DOMParser().parseFromString(desc, 'text/html').querySelector('body').innerHTML;
          });
        });

        cards_tab_2.forEach((card, index) => {
          card.addEventListener('click', () => {
            // Change card Style
            cards_tab_2.forEach((c) => {
              c.classList.remove('active_card');
            });
            card.classList.add('active_card');

            this.querySelectorAll('.tab_content_container')[1]
              .querySelectorAll('.main_content_rendered_container')
              .forEach((c) => {
                c.style.display = 'none';
              });
            this.querySelectorAll('.tab_content_container')[1].querySelectorAll('.main_content_rendered_container')[
              index
            ].style.display = 'flex';

            // Get Each Card Data as attributes
            let collection_name = card.getAttribute('collection_name');
            let desc = card.getAttribute('collection_desc');
            let img_overlay_src = card.getAttribute('img_overlay');

            // Get the title, Paragraph section and button of the render container
            let content_p = this.querySelectorAll('.tab_content_container')[1].querySelector('.content_p');
            let title_block = this.querySelectorAll('.tab_content_container')[1].querySelector('.content_title');
            let img = this.querySelectorAll('.tab_content_container')[1].querySelector('.img_overlay img');

            img.src = img_overlay_src;
            title_block.innerHTML = collection_name;
            content_p.innerHTML = new DOMParser().parseFromString(desc, 'text/html').querySelector('body').innerHTML;
          });
        });

        // Initial adjustment
        adjustAllMaxHeights();

        // Adjust heights on window resize
        window.addEventListener('resize', adjustAllMaxHeights);
      }

      toggleTabsContent() {
        let tabs = this.querySelectorAll('.tab_choice_item');
        let tabs_contents = this.querySelectorAll('.tab_content_container');
        tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => {
            //Change Style of the tab button
            tabs.forEach((t) => {
              t.classList.remove('active_tab');
            });
            tab.classList.add('active_tab');

            //Change display for the corresponding tab
            tabs_contents.forEach((tc) => {
              tc.style.display = 'none';
            });
            tabs_contents[index].style.display = 'flex';
          });
        });
      }
    }
  );
}
