<script lang="ts">
  import type { IconComponentProps } from 'phosphor-svelte';

  const props = $props<IconComponentProps>();
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="{props.weight || 2}"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={props.class}
  style={props.style}
  aria-label="Xunfei"
>
  <!-- 讯飞图标简化版 -->
  <path d="M12 2L2 7l10 5 10-5-10-5z" />
  <path d="M2 17l10 5 10-5" />
  <path d="M2 12l10 5 10-5" />
</svg>
