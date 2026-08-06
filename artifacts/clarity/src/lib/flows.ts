/**
 * Client-side definitions for the guided action flows.
 *
 * Field `name`s must match the server's intent field names exactly —
 * the server derives requirement completion from these payload keys.
 */

export type FlowFieldType = 'text' | 'date' | 'select' | 'radio' | 'percent';

export interface FlowFieldOption {
  value: string;
  label: string;
  helper?: string;
}

export interface FlowField {
  name: string;
  label: string;
  type: FlowFieldType;
  placeholder?: string;
  helper?: string;
  options?: FlowFieldOption[];
  defaultValue?: string;
}

export interface FlowConfig {
  intentId: string;
  reviewTitle: string;
  reviewBody: string[];
  citation?: string;
  fields: FlowField[];
  confirmNote: string;
}

export const FLOW_CONFIGS: Record<string, FlowConfig> = {
  'add-beneficiary': {
    intentId: 'add-beneficiary',
    reviewTitle: 'Your current designations',
    reviewBody: [
      'Michael Walker (son) — Primary beneficiary, 100%.',
      'No contingent beneficiary is on file. If a primary beneficiary could not receive the death benefit, it would be paid to your estate, which can mean probate delays and costs.',
      'Adding a contingent (backup) beneficiary closes that gap. It does not change what Michael receives.',
    ],
    citation: 'From your contract — "Beneficiary Designations," p. 33',
    fields: [
      {
        name: 'beneficiaryName',
        label: 'Beneficiary full legal name',
        type: 'text',
        placeholder: 'For example: Sarah Walker',
        helper: 'Use the name exactly as it appears on their government ID.',
      },
      {
        name: 'relationship',
        label: 'Relationship to you',
        type: 'select',
        options: [
          { value: 'Spouse', label: 'Spouse' },
          { value: 'Daughter', label: 'Daughter' },
          { value: 'Son', label: 'Son' },
          { value: 'Grandchild', label: 'Grandchild' },
          { value: 'Parent', label: 'Parent' },
          { value: 'Sibling', label: 'Sibling' },
          { value: 'Friend', label: 'Friend' },
          { value: 'Trust or estate', label: 'Trust or estate' },
          { value: 'Other', label: 'Other' },
        ],
      },
      {
        name: 'dateOfBirth',
        label: 'Date of birth',
        type: 'date',
        helper: 'We use this to verify identity when a claim is made.',
      },
      {
        name: 'share',
        label: 'Percentage share',
        type: 'percent',
        defaultValue: '100',
        helper: 'Shares among beneficiaries of the same level must total 100%.',
      },
      {
        name: 'kind',
        label: 'Primary or contingent',
        type: 'radio',
        options: [
          {
            value: 'Contingent',
            label: 'Contingent (backup)',
            helper: 'Receives the benefit only if no primary beneficiary can.',
          },
          {
            value: 'Primary',
            label: 'Primary',
            helper: 'First in line for the death benefit.',
          },
        ],
      },
    ],
    confirmNote:
      'Beneficiary changes take effect when recorded — usually the same day. You can update designations again at any time at no cost.',
  },

  'take-withdrawal': {
    intentId: 'take-withdrawal',
    reviewTitle: 'Before you start',
    reviewBody: [
      'Withdrawals within your annual free-withdrawal amount avoid surrender charges. Your Explore page shows the exact remaining amount for this contract year.',
      'Withdrawals may reduce your protected income base proportionally. This flow explains each effect before you submit — nothing is sent until you confirm.',
    ],
    citation: 'From your contract — "Withdrawal Provisions"',
    fields: [
      {
        name: 'amount',
        label: 'Withdrawal amount',
        type: 'text',
        placeholder: 'For example: $5,000',
      },
      {
        name: 'withholding',
        label: 'Federal tax withholding preference',
        type: 'select',
        options: [
          { value: '10% federal withholding', label: '10% federal withholding (default)' },
          { value: 'No federal withholding', label: 'No federal withholding' },
          { value: 'Custom withholding', label: 'Custom — the service team will confirm' },
        ],
      },
      {
        name: 'destination',
        label: 'Destination account',
        type: 'select',
        options: [
          { value: 'Bank account on file', label: 'Bank account on file' },
          { value: 'Check by mail', label: 'Check by mail' },
        ],
      },
    ],
    confirmNote:
      'This is educational information, not tax advice. Withholding choices affect your tax filing — a tax professional can help you decide what fits your situation.',
  },

  'update-address': {
    intentId: 'update-address',
    reviewTitle: 'Before you start',
    reviewBody: [
      'Address changes update where statements, tax forms, and confirmations are mailed.',
      'Moves to a new state can change which tax forms you receive, so a quick identity verification may be requested after you submit.',
    ],
    fields: [
      { name: 'street', label: 'New street address', type: 'text', placeholder: 'Street and number' },
      { name: 'cityStateZip', label: 'City, state, ZIP', type: 'text', placeholder: 'City, ST 00000' },
      { name: 'effectiveDate', label: 'Effective date', type: 'date' },
    ],
    confirmNote: 'Your old address stays on file for records. Tax forms already issued are not re-mailed automatically.',
  },

  'update-bank': {
    intentId: 'update-bank',
    reviewTitle: 'Before you start',
    reviewBody: [
      'The bank account on file is where withdrawals and income payments are sent.',
      'For your protection, changes to banking details are verified before the first payment to a new account.',
    ],
    fields: [
      { name: 'routingNumber', label: 'Bank routing number', type: 'text', placeholder: '9 digits' },
      { name: 'accountNumber', label: 'Account number', type: 'text' },
      {
        name: 'accountType',
        label: 'Account type',
        type: 'radio',
        options: [
          { value: 'Checking', label: 'Checking' },
          { value: 'Savings', label: 'Savings' },
        ],
      },
    ],
    confirmNote: 'A small verification step protects against unauthorized changes. Payments continue to the existing account until verification completes.',
  },

  'request-document': {
    intentId: 'request-document',
    reviewTitle: 'Before you start',
    reviewBody: [
      'Most documents are available instantly in your Documents library. Use this request for certified copies or documents not shown there.',
    ],
    fields: [
      { name: 'documentName', label: 'Which document you need', type: 'text', placeholder: 'For example: Contract certificate' },
      {
        name: 'delivery',
        label: 'Delivery preference',
        type: 'select',
        options: [
          { value: 'Secure digital delivery', label: 'Secure digital delivery' },
          { value: 'Mail to address on file', label: 'Mail to address on file' },
        ],
      },
    ],
    confirmNote: 'Digital delivery is usually same-day. Mailed documents typically arrive within 7–10 business days.',
  },

  'schedule-call': {
    intentId: 'schedule-call',
    reviewTitle: 'Before you book time with Robert',
    reviewBody: [
      'Robert Chen has been your financial professional since 2022. His office confirms appointments within one business day.',
      'Anything you have explored here — questions, scenarios, or requests — can be shared with him first, so you will not have to explain it again.',
      'Booking a conversation never changes anything about your contract. It is simply time on his calendar.',
    ],
    fields: [
      {
        name: 'preferredTimes',
        label: 'Preferred times',
        type: 'text',
        placeholder: 'For example: Weekday mornings, or Tuesday after 2pm',
        helper: "Give one or two windows that work for you. Robert's office will confirm one.",
      },
      {
        name: 'topic',
        label: 'What you want to discuss',
        type: 'text',
        placeholder: 'For example: My renewal options before March 2028',
        helper: 'A sentence is plenty — it helps Robert prepare so the time is useful.',
      },
    ],
    confirmNote:
      "This sends a scheduling request to Robert Chen's office. Nothing about your contract changes.",
  },
  'renewal-options': {
    intentId: 'renewal-options',
    reviewTitle: 'Before you start',
    reviewBody: [
      'Your contract anniversary is when new cap and shield rates take effect. Reviewing options ahead of time means no deadline pressure.',
      'This request schedules the review — it does not change your allocations.',
    ],
    fields: [
      {
        name: 'reviewPreference',
        label: "How you'd like to review options",
        type: 'select',
        options: [
          { value: 'Online summary first', label: 'Online summary first' },
          { value: 'Call with the service team', label: 'Call with the service team' },
          { value: 'Through my advisor', label: 'Through my advisor' },
        ],
      },
    ],
    confirmNote: 'Educational information only. Allocation decisions are yours — your advisor can walk through tradeoffs with you.',
  },
};
