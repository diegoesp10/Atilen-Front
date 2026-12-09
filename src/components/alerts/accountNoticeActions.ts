import type { Component } from 'vue';
import ResendVerificationAction from '@/components/alerts/ResendVerificationAction.vue';
import type { AccountNoticeAction } from '@/utils/accountNotices';

/** El botón de lo que se puede hacer desde un aviso de la cuenta, igual en la campanita y en la página «Avisos». */
export const ACCOUNT_NOTICE_ACTIONS: Record<AccountNoticeAction, Component> = {
  'resend-verification': ResendVerificationAction,
};
