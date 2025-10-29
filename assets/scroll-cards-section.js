if (!customElements.get('scroll-cards-component')) {
  customElements.define(
    'scroll-cards-component',
    class ScrollCardsComponent extends HTMLElement {
      constructor() {
        super();
        this.handleScroll();
        this.currentIndex = 0;
        this.previousIndex = 0;
        this.isDraggingBar = false;
        this.barStartX = 0;
        this.current_scroll_percentage = 0;
        this.startX = 0;
        this.endX = 0;

        this.handleProgressBar();
      }
      handleScroll() {
        let cards_container_wrapper = this.querySelector('.cards_container_wrapper');

        const computedStyle = window.getComputedStyle(cards_container_wrapper);
        const gap = computedStyle.gap; //Get the gap to ensure a perfect scroll
        let cards_container = this.querySelector('.cards_container');
        //Scroll when click on a card
        let cards = this.querySelectorAll('.card_item');
        cards.forEach((card, index) => {
          card.addEventListener('click', () => {
            //When we click on a card this is the class toggle
            cards.forEach((c) => {
              c.classList.remove('active_card');
            });
            card.classList.add('active_card');
            //Track the index
            this.currentIndex = index;
            this.renderContent(this.currentIndex);
            //Scroll to the card
            let distance_between_indexes = this.currentIndex - this.previousIndex;
            cards_container.scrollBy({
              left: (card.offsetWidth + parseFloat(gap)) * distance_between_indexes,
              behavior: 'smooth',
            });
            this.previousIndex = this.currentIndex;
          });
        });

        //Scroll when click on arrow
        let arrow_right_container = this.querySelector('.arrow_right_container');
        let arrow_left_container = this.querySelector('.arrow_left_container');
        arrow_right_container.addEventListener('click', () => {
          this.previousIndex = this.currentIndex;
          if (this.currentIndex == cards.length - 1) {
            return;
          } else {
            this.currentIndex += 1;
            this.renderContent(this.currentIndex);

            cards.forEach((c) => {
              c.classList.remove('active_card');
            });
            cards[this.currentIndex].classList.add('active_card');
            cards_container.scrollBy({
              left: (cards[0].offsetWidth + parseFloat(gap)) * 1,
              behavior: 'smooth',
            });
          }
        });
        arrow_left_container.addEventListener('click', () => {
          this.previousIndex = this.currentIndex;
          if (this.currentIndex == 0) {
            return;
          } else {
            this.currentIndex -= 1;
            this.renderContent(this.currentIndex);

            cards.forEach((c) => {
              c.classList.remove('active_card');
            });
            cards[this.currentIndex].classList.add('active_card');
            cards_container.scrollBy({
              left: (cards[0].offsetWidth + parseFloat(gap)) * -1,
              behavior: 'smooth',
            });
          }
        });

        //Scroll when finger swipe for mobile
        cards_container.addEventListener('touchstart', (e) => {
          this.startX = e.touches[0].clientX;
        });

        cards_container.addEventListener('touchmove', (e) => {
          this.endX = e.touches[0].clientX;
        });
        cards_container.addEventListener('touchend', () => {
          const diffX = this.endX - this.startX;
          if (window.innerWidth < 550) {
            if (Math.abs(diffX) > 50) {
              // Minimum swipe distance
              if (diffX > 0) {
                if (this.currentIndex > 0) {
                  this.previousIndex = this.currentIndex;
                  this.currentIndex -= 1;
                  this.renderContent(this.currentIndex);

                  cards.forEach((c) => {
                    c.classList.remove('active_card');
                  });
                  cards[this.currentIndex].classList.add('active_card');
                  cards_container.scrollBy({
                    left: (cards[0].offsetWidth + parseFloat(gap)) * -1,
                    behavior: 'smooth',
                  });
                }
              } else {
                if (this.currentIndex + 1 < cards.length) {
                  this.previousIndex = this.currentIndex;
                  this.currentIndex += 1;
                  this.renderContent(this.currentIndex);

                  cards.forEach((c) => {
                    c.classList.remove('active_card');
                  });
                  cards[this.currentIndex].classList.add('active_card');
                  cards_container.scrollBy({
                    left: (cards[0].offsetWidth + parseFloat(gap)) * 1,
                    behavior: 'smooth',
                  });
                }
              }
            }
          }
        });
      }
      handleProgressBar() {
        let progress_bar = this.querySelector('.progress');
        let progress_wrapper = this.querySelector('.progress_wrapper');
        const sliderCardsContainerWrapper = this.querySelector('.cards_container');
        const maxScrollLeft = sliderCardsContainerWrapper.scrollWidth - sliderCardsContainerWrapper.clientWidth;
        const percentage = 100 - (maxScrollLeft / sliderCardsContainerWrapper.scrollWidth) * 100;
        progress_wrapper.style.width = percentage + '%';

        // Function to update progress bar position
        const updateProgressBarPosition = () => {
          const scrollLeft = sliderCardsContainerWrapper.scrollLeft;
          const scrollPercentage = scrollLeft / maxScrollLeft;
          const progressBarWidth = this.querySelector('.progress_bar').offsetWidth;
          const progressWrapperWidth = this.querySelector('.progress_wrapper').offsetWidth;
          const newLeft = scrollPercentage * (progressBarWidth - progressWrapperWidth);
          progress_wrapper.style.left = newLeft + 'px';
        };

        sliderCardsContainerWrapper.addEventListener('scroll', updateProgressBarPosition);

        // Mouse events handlers
        progress_bar.addEventListener('mousedown', (e) => {
          this.isDraggingBar = true;
          progress_bar.style.cursor = 'pointer';
          this.barStartX = e.pageX - this.querySelector('.progress_wrapper').offsetLeft;
        });

        progress_bar.addEventListener('mouseup', () => {
          this.isDraggingBar = false;
        });

        progress_bar.addEventListener('mouseleave', () => {
          this.isDraggingBar = false;
        });

        progress_bar.addEventListener('mousemove', (e) => {
          if (!this.isDraggingBar) return;
          e.preventDefault();
          const left = e.pageX - this.barStartX;
          if (
            left >= -10 &&
            left <=
              this.querySelector('.progress_bar').offsetWidth - this.querySelector('.progress_wrapper').offsetWidth + 10
          ) {
            this.querySelector('.progress_wrapper').style.left = left + 'px';
            this.current_scroll_percentage =
              left /
              (this.querySelector('.progress_bar').offsetWidth - this.querySelector('.progress_wrapper').offsetWidth);
            const scrollAmount = Math.round(maxScrollLeft * this.current_scroll_percentage.toFixed(2));
            sliderCardsContainerWrapper.scrollTo({
              left: scrollAmount,
            });
          }
        });

        // Initial call to set progress bar position
        updateProgressBarPosition();
      }
      renderContent(index) {
        let inner_text_containers = this.querySelectorAll('.inner_text_container');
        inner_text_containers.forEach((c) => {
          c.style.display = 'none';
        });
        inner_text_containers[index].style.display = 'flex';
      }
    }
  );
}
