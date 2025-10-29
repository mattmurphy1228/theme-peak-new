if (!customElements.get('faq-section-component')) {
  customElements.define(
    'faq-section-component',
    class FaqSectionComponent extends HTMLElement {

      connectedCallback() {
        // Ensure the dropdown handling logic is initialized after the component is connected to the DOM
        this.handleDropdown();
      }

      handleDropdown() {
        const dropDownTabs = this.querySelectorAll('.dropdown_tab');
        dropDownTabs.forEach((dropDownTab) => {
          dropDownTab.addEventListener('click', () => {
            // Close the previously active tab
            dropDownTabs.forEach((dt) => {
              if (dt !== dropDownTab) {
                dt.classList.remove('active_dropdow_tab');
              }
            });
            dropDownTab.classList.toggle('active_dropdow_tab');
          });
        });
      }
    }
  );
}
