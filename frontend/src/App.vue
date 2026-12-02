<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { configureApi } from './services/api'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
const router = useRouter()
const offline = ref(false)
const retrying = ref(false)

function handleExpired() {
  auth.clearSession()
  router.push('/login')
}

function handleOffline() {
  offline.value = true
}

function handleOnline() {
  offline.value = false
}

async function retryConnection() {
  retrying.value = true
  await configureApi(true)
  window.location.reload()
}

onMounted(() => {
  window.addEventListener('auth:expired', handleExpired)
  window.addEventListener('api:offline', handleOffline)
  window.addEventListener('api:online', handleOnline)
})

onUnmounted(() => {
  window.removeEventListener('auth:expired', handleExpired)
  window.removeEventListener('api:offline', handleOffline)
  window.removeEventListener('api:online', handleOnline)
})
</script>

<template>
  <div v-if="offline" style="position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 9999; display: flex; align-items: center; gap: 12px; max-width: calc(100vw - 24px); padding: 10px 14px; border: 1px solid #fecaca; border-radius: 10px; background: #fff1f2; color: #9f1239; box-shadow: 0 8px 24px rgba(15, 23, 42, .12); font-size: 13px;">
    <span>Server unreachable. Retrying automatically.</span>
    <button class="btn btn-sm btn-primary" style="white-space: nowrap" :disabled="retrying" @click="retryConnection">
      {{ retrying ? 'Retrying…' : 'Retry now' }}
    </button>
  </div>
  <RouterView />
</template>
