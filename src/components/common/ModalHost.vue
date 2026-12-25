<template>
  <!-- 視窗一律放在 body 底下，開關都有動畫；裡面一次放一個 -->
  <Teleport to="body">
    <Transition name="dialog"><slot /></Transition>
  </Teleport>
</template>
