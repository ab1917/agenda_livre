import { PaymentOption } from './payment/PaymentOption';

interface NewPaymentOptionProps {
  professionalId: string;
  appointmentId?: string;
  amount: number;
  description: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  onPaymentGenerated?: (paymentData: {
    paymentId: string;
    paymentLink?: string;
    paymentMethod?: string;
    qrCode?: string;
    qrCodeText?: string;
  }) => void;
  onPaymentConfirmed?: (paymentId: string) => void;
  onSkipPayment?: () => void;
  redirectUrl?: string;
}

export default function NewPaymentOption({
  professionalId,
  appointmentId,
  amount,
  description,
  clientName,
  clientEmail,
  clientPhone,
  onPaymentGenerated,
  onPaymentConfirmed,
  onSkipPayment,
  redirectUrl
}: NewPaymentOptionProps) {
  return (
    <PaymentOption
      professionalId={professionalId}
      appointmentId={appointmentId}
      amount={amount}
      description={description}
      clientData={{
        name: clientName,
        email: clientEmail,
        phone: clientPhone
      }}
      onPaymentGenerated={onPaymentGenerated}
      onPaymentConfirmed={onPaymentConfirmed}
      onSkipPayment={onSkipPayment}
      redirectUrl={redirectUrl}
    />
  );
}