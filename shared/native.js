// The iPhone and Android apps (mobile/) set window.SavvyNative before any page script runs. On the website it is null.
// In the phone apps every lesson is open and nothing is for sale, so no plan, price or checkout is shown there.
export const N = window.SavvyNative || null;
