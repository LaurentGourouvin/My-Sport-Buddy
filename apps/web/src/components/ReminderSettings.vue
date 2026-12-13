<script setup lang="ts">
import { Bell, BellOff, Send } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { isInstalled, isIos } from '../services/pwa';
import {
  currentSubscription, deviceTimeZone, disablePush, enablePush, fetchPushStatus, pushSupported, sendTestPush, type PushStatus,
} from '../services/push';
import { useTrainingStore } from '../stores/training';

const DEFAULT_TIME = '18:00';
const { t } = useI18n();
const training = useTrainingStore();

const status = ref<PushStatus | null>(null);
const supported = ref(false);
const subscribed = ref(false);
const permission = ref<NotificationPermission>('default');
const busy = ref(false);
const message = ref('');
const time = ref(training.profile?.reminderTime ?? DEFAULT_TIME);

/** Sur iPhone, les notifications n'existent que dans l'appli installée sur l'écran d'accueil. */
const needsInstall = isIos() && !isInstalled();
const state = computed(() => {
  if (!status.value) return 'loading';
  if (!status.value.enabled) return 'server-off';
  if (needsInstall) return 'install';
  if (!supported.value) return 'unsupported';
  if (permission.value === 'denied') return 'blocked';
  return subscribed.value ? 'on' : 'off';
});

onMounted(async () => {
  supported.value = await pushSupported();
  if ('Notification' in globalThis) permission.value = Notification.permission;
  subscribed.value = !!(await currentSubscription());
  status.value = await fetchPushStatus().catch(() => ({ enabled: false, publicKey: null, devices: 0 }));
  time.value = training.profile?.reminderTime ?? DEFAULT_TIME;
});

async function run(action: () => Promise<void>) {
  busy.value = true;
  message.value = '';
  try {
    await action();
  } catch {
    message.value = t('reminders.error');
  } finally {
    busy.value = false;
  }
}

/** Appelé directement par le toucher sur le bouton : iOS exige un geste pour demander la permission. */
const enable = () => run(async () => {
  const result = await enablePush(status.value!.publicKey!);
  if (result === 'denied') {
    permission.value = 'denied';
    return;
  }
  status.value = result;
  subscribed.value = true;
  await training.saveProfile({ reminderTime: time.value, timeZone: deviceTimeZone() });
  message.value = t('reminders.enabled', { time: time.value });
});

const disable = () => run(async () => {
  status.value = await disablePush();
  subscribed.value = false;
  // Plus aucun appareil abonné : on coupe aussi le rappel côté serveur.
  if (status.value.devices === 0) await training.saveProfile({ reminderTime: null });
  message.value = t('reminders.disabled');
});

const saveTime = () => run(async () => {
  await training.saveProfile({ reminderTime: time.value, timeZone: deviceTimeZone() });
  message.value = t('reminders.enabled', { time: time.value });
});

const test = () => run(async () => {
  const { sent } = await sendTestPush();
  message.value = sent > 0 ? t('reminders.testSent') : t('reminders.error');
});
</script>

<template>
  <section class="card">
    <div class="card-title"><Bell :size="18" /><h2>{{ t('reminders.title') }}</h2></div>
    <p class="muted small">{{ t('reminders.intro') }}</p>
    <p v-if="state === 'server-off'" class="notice small">{{ t('reminders.serverOff') }}</p>
    <p v-else-if="state === 'install'" class="notice small">{{ t('reminders.installFirst') }}</p>
    <p v-else-if="state === 'unsupported'" class="notice small">{{ t('reminders.unsupported') }}</p>
    <p v-else-if="state === 'blocked'" class="notice small">{{ t('reminders.blocked') }}</p>
    <template v-else-if="state === 'on' || state === 'off'">
      <form class="time-row" @submit.prevent="saveTime">
        <div>
          <label for="reminder-time">{{ t('reminders.time') }}</label>
          <input id="reminder-time" v-model="time" type="time" step="300" required />
        </div>
        <button v-if="state === 'on'" class="btn btn-ghost" type="submit" :disabled="busy">{{ t('common.save') }}</button>
      </form>
      <div class="row-buttons">
        <button v-if="state === 'off'" class="btn" :disabled="busy" @click="enable"><Bell :size="18" /> {{ t('reminders.enable') }}</button>
        <template v-else>
          <button class="btn btn-ghost" :disabled="busy" @click="test"><Send :size="18" /> {{ t('reminders.test') }}</button>
          <button class="btn btn-ghost" :disabled="busy" @click="disable"><BellOff :size="18" /> {{ t('reminders.disable') }}</button>
        </template>
      </div>
    </template>
    <output v-if="message" class="notice small gap">{{ message }}</output>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.small { margin-top: 0; }
.time-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 0.6rem; margin: 0.6rem 0; }
.time-row > div:only-child { grid-column: 1 / -1; }
.row-buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.row-buttons .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; flex: 1 1 14rem; }
.gap { display: block; margin-top: 0.75rem; }
</style>
