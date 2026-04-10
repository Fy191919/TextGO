<script lang="ts" module>
  import { buildFormSchema } from '$lib/constraint';
  import { m } from '$lib/paraglide/messages';

  // form schema
  export const schema = buildFormSchema(({ text }) => ({
    name: text().maxlength(64),
    path: text().maxlength(512)
  }));
</script>

<script lang="ts">
  import { enhance } from '$app/forms';
  import { Label, Modal, alert } from '$lib/components';
  import { Loading } from '$lib/states.svelte';
  import type { CustomBrowser } from '$lib/types';

  const { browsers }: { browsers: CustomBrowser[] } = $props();
  const loading = new Loading();

  let browserId: string = $state('');
  let browserName: string = $state('');
  let browserPath: string = $state('');

  // fill form fields
  const fillForm = (browser: CustomBrowser) => {
    browserName = browser.id;
    browserPath = browser.path;
  };

  // show modal dialog
  let modal: Modal;
  export const showModal = (id?: string) => {
    if (id) {
      const browser = browsers.find((b) => b.id === id);
      if (!browser) {
        return;
      }
      browserId = id;
      fillForm(browser);
    }
    modal.show();
  };

  /**
   * Save browser to persistent storage.
   *
   * @param form - form element
   */
  function save(form: HTMLFormElement) {
    // validate inputs
    browserName = browserName.trim();
    let browser = browsers.find((b) => b.id === browserName);
    if (browser && browser.id !== browserId) {
      alert({ level: 'error', message: m.name_already_used() });
      const nameInput = form.querySelector('input[name="name"]');
      (nameInput as HTMLInputElement | null)?.focus();
      return;
    }
    browserPath = browserPath.trim();
    if (!browserPath) {
      const pathInput = form.querySelector('input[name="path"]');
      (pathInput as HTMLInputElement | null)?.focus();
      return;
    }

    // start saving
    loading.start();
    browser = browsers.find((b) => b.id === browserId);
    if (browser) {
      // update browser
      if (browser.id !== browserName) {
        browser.id = browserName;
      }
      browser.name = browserName;
      browser.path = browserPath;
      alert('Browser updated successfully');
    } else {
      // add new browser
      browsers.push({
        id: browserName,
        name: browserName,
        path: browserPath
      });
      // reset form
      browserName = '';
      browserPath = '';
      alert('Browser added successfully');
    }
    modal.close();
    loading.end();
  }
</script>

<Modal title="{browserId ? 'Update' : 'Add'} Browser" bind:this={modal}>
  <form
    method="post"
    use:enhance={({ formElement, cancel }) => {
      cancel();
      save(formElement);
    }}
  >
    <fieldset class="fieldset">
      <Label required>Browser Name</Label>
      <input class="autofocus input input-sm grow" {...schema.name} bind:value={browserName} />
      <Label required>Browser Path / Command</Label>
      <input
        class="input input-sm w-full"
        {...schema.path}
        bind:value={browserPath}
        placeholder="e.g., chrome, C:\\Program Files\\Brave\\brave.exe"
      />
    </fieldset>
    <div class="modal-action">
      <button type="button" class="btn" onclick={() => modal.close()}>Cancel</button>
      <button type="submit" class="btn btn-submit" disabled={loading.started}>
        Confirm
        {#if loading.delayed}
          <span class="loading loading-xs loading-dots"></span>
        {/if}
      </button>
    </div>
  </form>
</Modal>
