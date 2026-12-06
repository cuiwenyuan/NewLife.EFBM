/**
 * 四个 EFBM 运维页的公共状态：权限探测、操作人、结果面板、错误文案、时间格式化。
 *
 * 这些原本每页各抄一份，权限黄条的措辞还与后端 Capability 的字段名耦合。
 * 集中到这里后，页面只关心自己的业务动作。
 */
import { computed, reactive, ref, type Reactive } from 'vue';
import { apiGet, describeError } from '../api/admin';
import type { Capability } from '../api/types';

export interface ResultState {
  ok: boolean;
  text: string;
}

export interface PageOptions {
  /** 页面是否需要「修改」权限，决定权限黄条要不要提示 */
  useWrite?: boolean;
  /** 页面是否需要「删除」权限 */
  useDelete?: boolean;
  /** 权限缺失时那句动作说明，如「手动关闭按钮已隐藏」 */
  hint?: string;
}

/** 后端时间统一按本地时区展示；空值给破折号，坏值原样返回便于排查 */
export function formatTime(v?: string | number | Date | null): string {
  if (v === null || v === undefined || v === '') return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

export function useEfbmPage(prefix: string, options: PageOptions = {}) {
  const { useWrite = true, useDelete = true, hint = '相关操作已隐藏。' } = options;

  const canWrite = ref(false);
  const canDelete = ref(false);
  const operatorName = ref('');
  const loggedOut = ref(false);
  const limitTip = ref('');
  const result: Reactive<ResultState> = reactive({ ok: true, text: '' });

  const who = computed(() => {
    if (loggedOut.value) return '未登录';
    const name = operatorName.value;
    if (name) return `${name}${canWrite.value ? '' : '（只读）'}`;
    return canWrite.value ? '已登录' : '已登录（只读）';
  });

  function setResult(ok: boolean, text: string) {
    result.ok = ok;
    result.text = text;
  }

  /** 401 由官方 client 清令牌并跳转，这里只归类文案；页面不要自己写「回首页重新登录」 */
  function handle(e: unknown) {
    const { kind, text } = describeError(e);
    if (kind === 'unauthorized') loggedOut.value = true;
    setResult(false, text);
  }

  /** 拉取权限并生成黄条；QueueMonitor 的 useWrite/useDelete 都传 false，只取操作人名 */
  async function loadCapability() {
    try {
      const json = await apiGet<Capability>(`${prefix}/Capability`);
      if (json.code !== 0) return;
      const cap = json.data || ({} as Capability);
      canWrite.value = !!cap.canWrite;
      canDelete.value = !!cap.canDelete;
      operatorName.value = String(cap.operatorName || '').trim();

      const missing: string[] = [];
      if (useWrite && !canWrite.value) missing.push('修改');
      if (useDelete && !canDelete.value) missing.push('删除');
      limitTip.value = missing.length
        ? `当前账号（${operatorName.value || '未知'}）没有${missing.join('、')}权限，${hint}` +
          '如需对应操作，请联系管理员在「系统管理 → 角色」中授予权限。'
        : '';
    } catch (e) {
      handle(e);
    }
  }

  return {
    canWrite,
    canDelete,
    operatorName,
    loggedOut,
    limitTip,
    who,
    result,
    setResult,
    handle,
    loadCapability,
  };
}
