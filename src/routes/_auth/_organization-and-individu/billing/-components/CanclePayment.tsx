import { useTranslation } from "react-i18next";
import { useCancelTransaction } from "../-api/billing.query";
import Button from "../../../../../components/ui/Button";

const CanclePayment = ({ referenceId }: { referenceId: string | null }) => {
  const { t } = useTranslation();
  const { mutate: doCancelTx, isPending: isCanceling } = useCancelTransaction();

  const handleCancelPayment = () => {
    if (!referenceId) return;
    doCancelTx(referenceId);
  };

  return (
    <Button
      variant="outlined"
      color="neutral"
      fullWidth
      onClick={handleCancelPayment}
      loading={isCanceling}
      disabled={isCanceling}
    >
      {t("billing.cancelPaymentButton")}
    </Button>
  );
};

export default CanclePayment;
