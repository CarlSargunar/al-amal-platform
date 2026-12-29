"use client";

import { useState } from "react";
import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import { Input } from "@/components/Field";
import { Alert } from "@/components/States";
import { errorText, post } from "@/lib/api";
import type { PublicCampaign } from "@/lib/campaigns";
import { money } from "@/lib/labels";

type Props = { campaign: PublicCampaign; onClose: () => void; onPaid: () => void };

const SUGGESTED = [10, 25, 50, 100];
// null when Stripe can't be reached. The next opening tries again.
const connect = () => loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "", { locale: "ar" }).catch(() => null);

export default function DonateDialog(props: Props) {
  const [stripe] = useState(connect);
  return (
    <Dialog title="تبرع" onClose={props.onClose}>
      <Elements stripe={stripe}>
        <DonateForm {...props} />
      </Elements>
    </Dialog>
  );
}

function DonateForm({ campaign, onClose, onPaid }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const dollars = Number(amount);

  const donate = async () => {
    if (!/^\d+$/.test(amount) || dollars < 1 || dollars > 999999) {
      setAmountError("اكتب مبلغاً صحيحاً بالدولار، من 1 إلى 999,999");
      return;
    }
    const card = elements?.getElement(CardElement);
    if (!stripe || !card) {
      setError("لم تُفتح خانة البطاقة بعد. تحقق من الاتصال، ثم أغلق النافذة وافتحها من جديد.");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const { clientSecret } = await post<{ clientSecret: string }>("/api/donor/create-payment", {
        campaigns_id: campaign.id,
        amount: dollars,
      });
      const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } });
      if (result.error) {
        setError(result.error.message ?? "لم يتم الدفع. تحقق من بيانات البطاقة.");
      } else {
        setPaid(true);
        // Stripe tells the server about the payment, which usually takes a few seconds.
        [3000, 10000].forEach((delay) => setTimeout(onPaid, delay));
      }
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  if (paid)
    return (
      <div role="status" className="space-y-4">
        <p className="text-xl font-semibold text-green">شكراً لك. تم دفع {money(dollars)}.</p>
        <p>يظهر المبلغ في مجموع الحملة وفي صفحة «تبرعاتي» بعد أن يصلنا تأكيد الدفع، خلال لحظات عادة.</p>
        <Button onClick={onClose} className="w-full">
          العودة إلى الحملات
        </Button>
      </div>
    );

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        donate();
      }}
    >
      <p>
        {campaign.title}
        <span className="block text-mute">{campaign.organization.name}</span>
      </p>
      <div className="grid grid-cols-4 gap-2">
        {SUGGESTED.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={dollars === value}
            aria-label={money(value)}
            onClick={() => {
              setAmount(String(value));
              setAmountError(undefined);
            }}
            className="min-h-12 rounded-lg border-2 border-field font-semibold aria-pressed:border-blue aria-pressed:bg-soft"
          >
            <bdi dir="ltr">${value}</bdi>
          </button>
        ))}
      </div>
      <Input
        label="المبلغ بالدولار الأمريكي"
        inputMode="numeric"
        dir="ltr"
        value={amount}
        onChange={(e) => {
          setAmount(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
          setAmountError(undefined);
        }}
        error={amountError}
      />
      <div>
        <p className="mb-1 font-semibold">البطاقة</p>
        <div dir="ltr" className="min-h-12 rounded-lg border-2 border-field px-4 py-3">
          <CardElement options={{ hidePostalCode: true, style: { base: { fontSize: "17px", color: "#1a2954" } } }} />
        </div>
        <p className="mt-1 text-base text-mute">تتولى الدفع شركة Stripe، ولا تصل بيانات بطاقتك إلى منصة الأمل.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" busy={busy} busyText="جارٍ الدفع، لا تغلق النافذة" className="w-full">
        {dollars > 0 ? `ادفع ${money(dollars)}` : "ادفع"}
      </Button>
    </form>
  );
}
