<script>
  import { useWow } from 'wowjs/svelte';

  useWow(); // once for the whole app
  let count = $state(9);
</script>

<main>
  <header><h1>Scroll down</h1></header>
  <div class="cards" data-wow-stagger="0.1s">
    {#each { length: count }, i}
      <article class="card wow fadeInUp">Card {i + 1}</article>
    {/each}
  </div>
  <p><button onclick={() => { count += 3; }}>Add cards</button></p>
  <div class="bar wow fill" data-wow-scrub></div>
  <h2 class="wow fadeInUp">That's it</h2>
</main>
