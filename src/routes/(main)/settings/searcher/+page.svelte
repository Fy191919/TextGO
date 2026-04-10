<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { Browser, Button, Icon, List, Searcher, Setting } from '$lib/components';
  import { dumpExtension } from '$lib/helpers';
  import { m } from '$lib/paraglide/messages';
  import { customBrowsers, searchers } from '$lib/stores.svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { basename } from '@tauri-apps/api/path';
  import { open, save } from '@tauri-apps/plugin-dialog';
  import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
  import type { CustomBrowser, Searcher as SearcherType } from '$lib/types';
  import {
    GlobeIcon,
    MagnifyingGlassIcon,
    PencilSimpleLineIcon,
    SparkleIcon,
    PlusIcon,
    TrashIcon
  } from 'phosphor-svelte';

  // Helper function to get browser display name
  function getBrowserDisplayName(browserPath: string, customBrowsers: CustomBrowser[]): string {
    const customBrowser = customBrowsers.find((b) => b.path === browserPath);
    if (customBrowser) {
      return customBrowser.name;
    }
    return browserPath;
  }

  // searcher components
  let searcherCreator: Searcher;
  let searcherUpdater: Searcher;

  // browser components
  let browserCreator: Browser;
  let browserUpdater: Browser;

  // handle installation from clipboard
  afterNavigate(async () => {
    if (new URLSearchParams(window.location.search).get('install')) {
      const source = await invoke<string>('get_clipboard_text');
      searcherCreator.install(JSON.parse(source));
    }
  });
</script>

<Setting icon={MagnifyingGlassIcon} title={m.web_search()} class="min-h-(--app-h)">
  <div class="flex flex-col gap-4">
    <List
      icon={GlobeIcon}
      title="Custom Browsers"
      name="Browser"
      hint="Manage custom browsers for web search"
      bind:data={customBrowsers.current}
      oncreate={() => browserCreator.showModal()}
      ondelete={(item) => {
        const index = customBrowsers.current.indexOf(item);
        if (index !== -1) {
          customBrowsers.current.splice(index, 1);
        }
      }}
    >
      {#snippet row(item)}
        <GlobeIcon class="size-5 opacity-80" />
        <div class="list-col-grow flex items-center gap-4 truncate" title={item.name}>
          <span class="min-w-8 truncate text-base font-light">{item.name}</span>
          <span class="badge min-w-14 truncate badge-ghost badge-sm" title={item.path}>
            <span class="truncate opacity-60 text-xs">{item.path}</span>
          </span>
        </div>
        <Button
          icon={PencilSimpleLineIcon}
          onclick={(event) => {
            event.stopPropagation();
            browserUpdater.showModal(item.id);
          }}
        />
      {/snippet}
    </List>

    <List
      icon={SparkleIcon}
      title={m.search_action_count({ count: searchers.current.length })}
      name={m.search_action()}
      hint={m.web_search_hint()}
      bind:data={searchers.current}
      oncreate={() => searcherCreator.showModal()}
      onimport={async () => {
        try {
          const path = await open({
            multiple: false,
            directory: false,
            filters: [{ name: 'JSON', extensions: ['json'] }]
          });
          if (path) {
            const id = (await basename(path)).replace(/\.json$/i, '');
            const contents = await readTextFile(path);
            searcherCreator.install({
              id: id,
              ...JSON.parse(contents)
            });
          }
        } catch (error) {
          console.error(`Failed to import searcher: ${error}`);
        }
      }}
      onexport={async (item) => {
        try {
          const path = await save({
            defaultPath: `${item.id}.json`,
            filters: [{ name: 'JSON', extensions: ['json'] }]
          });
          if (path) {
            await writeTextFile(path, dumpExtension(item));
          }
        } catch (error) {
          console.error(`Failed to export searcher: ${error}`);
        }
      }}
    >
      {#snippet row(item)}
        <Icon icon={item.icon || 'MagnifyingGlass'} class="size-5" />
        <div class="list-col-grow flex items-center gap-4 truncate" title={item.id}>
          <span class="min-w-8 truncate text-base font-light">{item.id}</span>
          {#if item.browser}
            <span class="badge min-w-14 truncate badge-ghost badge-sm" title={item.browser}>
              <GlobeIcon class="size-4 shrink-0 opacity-80" />
              <span class="truncate opacity-80">{getBrowserDisplayName(item.browser, customBrowsers.current)}</span>
            </span>
          {/if}
        </div>
        <Button
          icon={PencilSimpleLineIcon}
          onclick={(event) => {
            event.stopPropagation();
            searcherUpdater.showModal(item.id);
          }}
        />
      {/snippet}
    </List>
  </div>
</Setting>

<Browser bind:this={browserCreator} browsers={customBrowsers.current} />
<Browser bind:this={browserUpdater} browsers={customBrowsers.current} />
<Searcher bind:this={searcherCreator} searchers={searchers.current} />
<Searcher bind:this={searcherUpdater} searchers={searchers.current} />
