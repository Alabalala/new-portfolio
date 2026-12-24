export const CONTACT_FORM_INPUT = [
  {
    name: "name",
    type: "text",
    labelKey: "name",
    placeholderKey: "placeholderName",
    required: true,
    minLength: 3,
    maxLength: 100,
  },
  {
    name: "email",
    type: "email",
    placeholderKey: "placeholderEmail",
    labelKey: "email",
    required: true,
    maxLength: 254,
  },
  {
    name: "message",
    type: "textarea",
    placeholderKey: "placeholderMessage",
    labelKey: "message",
    required: true,
    minLength: 10,
    maxLength: 3000,
  },
];
