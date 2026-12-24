<script setup lang="ts">
const issues = 'https://github.com/DfKimera/ourkinks-fyi/issues'
</script>

<template>
  <div class="page stack prose">
    <h1>Contact</h1>
    <h2>Questions, ideas and problems</h2>
    <p>Open an issue on GitHub. You need a free GitHub account.</p>
    <div>
      <a class="button" :href="issues" target="_blank" rel="noopener noreferrer">Open an issue</a>
    </div>
    <p class="panel locked">
      <strong>Issues are public.</strong> Do not write your links, your passwords, your answers or
      your real name there. We never need your links to help you.
    </p>
    <h2>Security problems</h2>
    <p>
      If you find a security problem, do not write the details in an issue. Open an issue that only
      asks for a private way to talk to us.
    </p>
    <h2>Lost links</h2>
    <p>
      We cannot recover a lost management link or password, because we never have them. The
      <RouterLink to="/about">privacy page</RouterLink> tells why.
    </p>
  </div>
</template>
