if (!customElements.get('blogs-list-component')) {
  customElements.define(
    'blogs-list-component',
    class BlogsListComponent extends HTMLElement {
      constructor() {
        super();
        this.posts = JSON.parse(this.querySelector('#articles').innerHTML);
        const uniqueTags = new Set();
        this.posts.forEach((post) => {
          let tags = post['post'].tags.split(', ').map((tag) => tag.trim());
          if (tags && Array.isArray(tags)) {
            tags.forEach((tag) => uniqueTags.add(tag));
          }
        });
        this.tags = Array.from(uniqueTags);
        this.handleFilterPostsTags();
        //Handle Tab filters
        this.handleTabFilter();
      }
      handleFilterPostsTags() {
        let filter_tab_container = this.querySelector('.filter_tab_container');
        this.tags.forEach((tag) => {
          const div = document.createElement('div');
          div.className = 'tab_filter_item';
          div.innerHTML = `${tag}`;
          filter_tab_container.appendChild(div);
        });
      }
      handleTabFilter() {
        let tabs = this.querySelectorAll('.tab_filter_item');
        const blogCards = this.querySelectorAll('.blog_card');
        tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => {
            tabs.forEach((t) => {
              t.classList.remove('active_filter_item');
            });
            tab.classList.add('active_filter_item');

            blogCards.forEach((card) => {
              const postData = this.posts.find((post) => post['post'].id == card.dataset.postId);

              if (
                postData &&
                postData['post'].tags
                  .split(', ')
                  .map((tag) => tag.trim())
                  .includes(this.tags[index])
              ) {
                card.style.display = 'flex';
              } else {
                card.style.display = 'none';
              }
            });
          });
        });
      }
    }
  );
}
