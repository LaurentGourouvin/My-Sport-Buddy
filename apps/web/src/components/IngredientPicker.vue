<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ArrowLeft, Check, Info, PackagePlus, Plus, Search, Star, X } from '@lucide/vue';
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { fmt, macrosFor, type Ingredient } from '../services/recipes';
import { useRecipesStore } from '../stores/recipes';

const emit = defineEmits<{ pick: [ingredient: Ingredient, grams: number]; close: [] }>();
const store = useRecipesStore();
const { t } = useI18n();
const per100 = (i: Ingredient) => t('ingredient.per100', { kcal: fmt(i.per100g.kcal), protein: fmt(i.per100g.protein) });

type Step = 'browse' | 'quantity' | 'create';
const step = ref<Step>('browse');
const query = ref('');
const results = ref<Ingredient[]>([]);
const loading = ref(false);
const chosen = ref<Ingredient | null>(null);
const grams = ref(100);
const gramsInput = ref<HTMLInputElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
const QUICK_GRAMS = [30, 50, 100, 150, 200, 250];

const custom = reactive({ name: '', kcal: 0, protein: 0, carbs: 0, fat: 0, error: '' });

onMounted(async () => {
  await store.loadShortcuts();
  searchInput.value?.focus();
});

let timer: ReturnType<typeof setTimeout> | undefined;
let lastQuery = '';
watch(query, (q) => {
  clearTimeout(timer);
  if (q.trim().length < 2) {
    results.value = [];
    return;
  }
  timer = setTimeout(async () => {
    loading.value = true;
    lastQuery = q;
    const found = await store.search(q);
    if (lastQuery === q) results.value = found;
    loading.value = false;
  }, 220);
});

const searching = computed(() => query.value.trim().length >= 2);
const preview = computed(() => (chosen.value ? macrosFor(chosen.value.per100g, grams.value) : null));

async function choose(i: Ingredient) {
  chosen.value = i;
  grams.value = 100;
  step.value = 'quantity';
  await nextTick();
  gramsInput.value?.select();
}

function confirm() {
  if (chosen.value && grams.value > 0) emit('pick', chosen.value, Math.round(grams.value));
}

function startCreate() {
  Object.assign(custom, { name: query.value.trim(), kcal: 0, protein: 0, carbs: 0, fat: 0, error: '' });
  step.value = 'create';
}

function customProblem(): string {
  if (!custom.name.trim()) return t('ingredient.errName');
  if (custom.protein + custom.carbs + custom.fat > 100) return t('ingredient.errMacros');
  return '';
}

async function saveCustom() {
  custom.error = customProblem();
  if (custom.error) return;
  try {
    const created = await store.createIngredient(custom.name.trim(), {
      kcal: custom.kcal || 0, protein: custom.protein || 0, carbs: custom.carbs || 0, fat: custom.fat || 0, fiber: 0,
    });
    await choose(created);
  } catch {
    custom.error = t('ingredient.errSave');
  }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')" @keydown.esc="emit('close')">
    <dialog open class="sheet" :aria-label="t('ingredient.add')">
      <!-- 1. Chercher -->
      <template v-if="step === 'browse'">
        <header class="row between">
          <h2>{{ t('ingredient.add') }}</h2>
          <button class="icon-btn" :aria-label="t('common.close')" @click="emit('close')"><X :size="18" /></button>
        </header>
        <div class="search">
          <Search :size="18" />
          <label for="ing-search" class="sr-only">{{ t('ingredient.searchLabel') }}</label>
          <input id="ing-search" ref="searchInput" v-model="query" type="search" :placeholder="t('ingredient.searchPlaceholder')" />
        </div>
        <div class="list">
          <template v-if="searching">
            <p v-if="!loading && !results.length" class="muted small hint">{{ t('ingredient.none', { q: query }) }}</p>
            <button v-for="i in results" :key="i.id" class="item" @click="choose(i)">
              <span class="txt">
                <strong>{{ i.name }}</strong>
                <span class="muted small">{{ per100(i) }}</span>
              </span>
              <Star v-if="i.source === 'custom'" :size="16" class="mine" :aria-label="t('ingredient.mine')" />
              <Plus :size="20" class="plus" />
            </button>
          </template>
          <template v-else-if="store.shortcuts">
            <template v-if="store.shortcuts.mine.length">
              <p class="eyebrow">{{ t('ingredient.mineTitle') }}</p>
              <button v-for="i in store.shortcuts.mine" :key="i.id" class="item" @click="choose(i)">
                <span class="txt"><strong>{{ i.name }}</strong><span class="muted small">{{ per100(i) }}</span></span>
                <Plus :size="20" class="plus" />
              </button>
            </template>
            <p class="eyebrow">{{ t('ingredient.common') }}</p>
            <button v-for="i in store.shortcuts.common" :key="i.id" class="item" @click="choose(i)">
              <span class="txt"><strong>{{ i.name }}</strong><span class="muted small">{{ per100(i) }}</span></span>
              <Plus :size="20" class="plus" />
            </button>
          </template>
        </div>
        <footer class="foot">
          <button class="btn btn-ghost btn-block" @click="startCreate"><PackagePlus :size="18" /> {{ t('ingredient.create') }}</button>
          <p class="muted small center">{{ t('ingredient.notFound') }}</p>
          <p v-if="store.shortcuts" class="muted source">{{ t('ingredient.source', { label: store.shortcuts.source.label, licence: store.shortcuts.source.licence }) }}</p>
        </footer>
      </template>

      <!-- 2. Quantité -->
      <template v-else-if="step === 'quantity' && chosen">
        <header class="row between">
          <button class="icon-btn" :aria-label="t('common.back')" @click="step = 'browse'"><ArrowLeft :size="18" /></button>
          <h2 class="grow">{{ t('ingredient.quantity') }}</h2>
          <button class="icon-btn" :aria-label="t('common.close')" @click="emit('close')"><X :size="18" /></button>
        </header>
        <div class="qty stack">
          <div>
            <strong>{{ chosen.name }}</strong>
            <p class="muted small">{{ chosen.category }}</p>
          </div>
          <div>
            <label for="grams">{{ t('ingredient.grams') }}</label>
            <div class="grams">
              <input id="grams" ref="gramsInput" v-model.number="grams" type="number" inputmode="numeric" min="1" max="5000" @keyup.enter="confirm" />
              <span>g</span>
            </div>
          </div>
          <div class="quick">
            <button v-for="g in QUICK_GRAMS" :key="g" class="chip" :class="{ on: grams === g }" @click="grams = g">{{ g }} g</button>
          </div>
          <div v-if="preview" class="preview">
            <div><strong>{{ fmt(preview.kcal) }}</strong><span>kcal</span></div>
            <div><strong>{{ fmt(preview.protein) }}</strong><span>{{ t('ingredient.proteinG') }}</span></div>
            <div><strong>{{ fmt(preview.carbs) }}</strong><span>{{ t('ingredient.carbsG') }}</span></div>
            <div><strong>{{ fmt(preview.fat) }}</strong><span>{{ t('ingredient.fatG') }}</span></div>
          </div>
          <p class="notice small"><Info :size="16" /> {{ t('ingredient.weighHint') }}</p>
        </div>
        <button class="btn btn-block" :disabled="!grams || grams <= 0" @click="confirm"><Check :size="18" /> {{ t('ingredient.addToRecipe') }}</button>
      </template>

      <!-- 3. Ingrédient perso -->
      <template v-else-if="step === 'create'">
        <header class="row between">
          <button class="icon-btn" :aria-label="t('common.back')" @click="step = 'browse'"><ArrowLeft :size="18" /></button>
          <h2 class="grow">{{ t('ingredient.newTitle') }}</h2>
          <button class="icon-btn" :aria-label="t('common.close')" @click="emit('close')"><X :size="18" /></button>
        </header>
        <form class="stack create" @submit.prevent="saveCustom">
          <p class="muted small">{{ t('ingredient.labelHint') }}</p>
          <div><label for="cname">{{ t('ingredient.name') }}</label><input id="cname" v-model="custom.name" maxlength="120" :placeholder="t('ingredient.namePlaceholder')" /></div>
          <div class="grid4">
            <div><label for="ck">{{ t('ingredient.energy') }}</label><input id="ck" v-model.number="custom.kcal" type="number" inputmode="decimal" step="0.1" min="0" max="900" /></div>
            <div><label for="cp">{{ t('ingredient.protein') }}</label><input id="cp" v-model.number="custom.protein" type="number" inputmode="decimal" step="0.1" min="0" max="100" /></div>
            <div><label for="cc">{{ t('ingredient.carbs') }}</label><input id="cc" v-model.number="custom.carbs" type="number" inputmode="decimal" step="0.1" min="0" max="100" /></div>
            <div><label for="cf">{{ t('ingredient.fat') }}</label><input id="cf" v-model.number="custom.fat" type="number" inputmode="decimal" step="0.1" min="0" max="100" /></div>
          </div>
          <p v-if="custom.error" class="notice small">{{ custom.error }}</p>
          <button class="btn btn-block" type="submit"><Check :size="18" /> {{ t('ingredient.saveAndChoose') }}</button>
        </form>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / 0.6); display: grid; align-items: end; }
.sheet {
  position: static; margin: 0; width: auto; max-width: none; color: inherit;
  background: var(--surface); border-top-left-radius: 22px; border-top-right-radius: 22px; border: 1px solid var(--border);
  max-height: 90vh; display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem; padding-bottom: calc(1rem + env(safe-area-inset-bottom));
}
@media (min-width: 720px) {
  .overlay { place-items: center; }
  .sheet { width: 600px; border-radius: 22px; max-height: 82vh; }
}
.grow { flex: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; margin: 0; }
.search { position: relative; }
.search svg { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.5rem; }
.list { overflow-y: auto; display: grid; gap: 0.4rem; align-content: start; min-height: 0; flex: 1; }
.list .eyebrow { margin: 0.4rem 0 0.1rem; }
.hint { padding: 1rem 0; text-align: center; }
.item {
  width: 100%; display: flex; align-items: center; gap: 0.6rem; text-align: left; font: inherit; color: inherit;
  background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.65rem 0.8rem; cursor: pointer; min-height: 56px;
}
.item:hover { border-color: var(--accent); }
.txt { flex: 1; display: grid; min-width: 0; }
.txt strong { font-weight: 600; font-size: 0.95rem; }
.plus, .mine { color: var(--accent-text); flex: none; }
.foot { display: grid; gap: 0.4rem; }
.source { font-size: 0.7rem; text-align: center; }
.center { text-align: center; }
.qty { overflow-y: auto; }
.grams { position: relative; }
.grams input { font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; min-height: 60px; padding-right: 2.5rem; }
.grams span { position: absolute; right: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-weight: 600; }
.quick { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.35rem; }
.quick .chip { min-height: 38px; padding: 0; justify-content: center; }
.preview { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.4rem; }
.preview div { background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 0.55rem 0.3rem; text-align: center; display: grid; }
.preview strong { font-family: var(--font-display); font-size: 1.3rem; }
.preview div:first-child strong { color: var(--accent-text); }
.preview span { font-size: 0.7rem; color: var(--muted); }
.create { overflow-y: auto; }
.grid4 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
</style>
