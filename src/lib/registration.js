export const buildRegistrationPayload = (values) => ({
  name: values.name.trim(),
  email: values.email.trim(),
  password: values.password,
  accountType: values.accountType,
  ...(values.accountType === "sell"
    ? {
        businessName: values.businessName.trim(),
        businessDescription: values.businessDescription.trim(),
        nidOrDocument: values.nidOrDocument.trim(),
      }
    : {}),
});
