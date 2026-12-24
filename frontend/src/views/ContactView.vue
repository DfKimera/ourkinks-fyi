<script setup lang="ts">
const repository = 'https://github.com/DfKimera/ourkinks-fyi'
const issues = `${repository}/issues`
const report = `${repository}/security/advisories/new`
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
      If you find a security problem, do not write about it in an issue. Send us a private report on
      GitHub. Only we can read it. You need a free GitHub account.
    </p>
    <div>
      <a class="button quiet" :href="report" target="_blank" rel="noopener noreferrer"
        >Send a private report</a
      >
    </div>
    <h2>Lost links</h2>
    <p>
      We cannot recover a lost management link or password, because we never have them. The
      <RouterLink to="/about">privacy page</RouterLink> tells why.
    </p>
  </div>
</template>
