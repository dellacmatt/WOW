<script setup>
import { ref } from 'vue';

const count = ref(9);
</script>

<template>
  <main>
    <header><h1>Scroll down</h1></header>
    <div class="cards" data-wow-stagger="0.1s">
      <article v-for="i in count" :key="i" class="card" v-wow="'fadeInUp'">Card {{ i }}</article>
    </div>
    <p><button @click="count += 3">Add cards</button></p>
    <div class="bar wow fill" data-wow-scrub></div>
    <h2 v-wow="'fadeInUp'">That's it</h2>
  </main>
</template>
