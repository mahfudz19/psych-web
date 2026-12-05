import type React from "react";
import { useTranslation } from "react-i18next";
import {
  useCreateSubscriptionPlanMutation,
  useUpdateSubscriptionPlanMutation,
} from "../-api/subscriptionPlan.query";
import type {
  SubscriptionPlan,
  TargetAudience,
} from "../-api/subscriptionPlan.type";
import Button from "../../../../../../components/ui/Button";
import Input from "../../../../../../components/ui/Input";
import Label from "../../../../../../components/ui/Label";
import Select from "../../../../../../components/ui/Select";
import Checkbox from "../../../../../../components/ui/Checkbox";

interface Props {
  subscriptionPlan?: SubscriptionPlan;
  onSuccessCallback?: () => void;
  onCancel?: () => void;
}

function SubscriptionPlanForm({
  subscriptionPlan,
  onSuccessCallback,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const isEdit = Boolean(subscriptionPlan);

  const createMutation = useCreateSubscriptionPlanMutation();
  const updateMutation = useUpdateSubscriptionPlanMutation();

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const maxSeatsVal = formData.get("maxSeats");

    const payload = {
      name: formData.get("name") as string,
      code: formData.get("code") as string,
      price: Number(formData.get("price")),
      durationDays: Number(formData.get("durationDays")),
      targetAudience: formData.get("targetAudience") as TargetAudience,
      maxSeats: maxSeatsVal ? Number(maxSeatsVal) : null,
      recommended: formData.get("recommended") === "on",
    };

    if (isEdit && subscriptionPlan) {
      updateMutation.mutate(
        { id: subscriptionPlan.id, data: payload },
        { onSuccess: () => onSuccessCallback?.() },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => onSuccessCallback?.(),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      <Checkbox
        id="recommended"
        name="recommended"
        defaultChecked={subscriptionPlan?.recommended}
        label={t("subscriptionPlan.form.recommended")}
      />

      {/* NAME */}
      <div>
        <Label htmlFor="name" className="mb-1.5">
          {t("subscriptionPlan.form.name")}{" "}
          <span className="text-error-main">*</span>
        </Label>
        <Input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={subscriptionPlan?.name}
          placeholder={t("subscriptionPlan.form.namePlaceholder")}
          className="w-full"
        />
      </div>

      {/* CODE */}
      <div>
        <Label htmlFor="code" className="mb-1.5">
          {t("subscriptionPlan.form.code")}{" "}
          <span className="text-error-main">*</span>
        </Label>
        <Input
          id="code"
          name="code"
          type="text"
          required
          defaultValue={subscriptionPlan?.code}
          placeholder={t("subscriptionPlan.form.codePlaceholder")}
          disabled={isEdit}
          className="w-full uppercase"
        />
      </div>

      {/* PRICE & DURATION */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="price" className="mb-1.5">
            {t("subscriptionPlan.form.price")}{" "}
            <span className="text-error-main">*</span>
          </Label>
          <Input
            id="price"
            name="price"
            type="number"
            min="0"
            step="1000"
            required
            defaultValue={subscriptionPlan?.price}
            placeholder={t("subscriptionPlan.form.pricePlaceholder")}
            className="w-full"
          />
        </div>

        <div>
          <Label htmlFor="durationDays" className="mb-1.5">
            {t("subscriptionPlan.form.durationDays")}{" "}
            <span className="text-error-main">*</span>
          </Label>
          <Input
            id="durationDays"
            name="durationDays"
            type="number"
            min="1"
            required
            defaultValue={subscriptionPlan?.durationDays}
            placeholder={t("subscriptionPlan.form.durationPlaceholder")}
            className="w-full"
          />
        </div>
      </div>

      {/* TARGET AUDIENCE */}
      <div>
        <Label htmlFor="targetAudience" className="mb-1.5">
          {t("subscriptionPlan.form.targetAudience")}{" "}
          <span className="text-error-main">*</span>
        </Label>
        <Select
          id="targetAudience"
          name="targetAudience"
          required
          defaultValue={subscriptionPlan?.targetAudience || ""}
          className="w-full"
        >
          <option value="" disabled>
            {t("subscriptionPlan.form.targetPlaceholder")}
          </option>
          <option value="USER">{t("subscriptionPlan.form.targetUser")}</option>
          <option value="ORGANIZATION">
            {t("subscriptionPlan.form.targetOrganization")}
          </option>
        </Select>
      </div>

      {/* MAX SEATS */}
      <div>
        <Label htmlFor="maxSeats" className="mb-1.5">
          {t("subscriptionPlan.form.maxSeats")}{" "}
          <span className="text-text-secondary font-normal lowercase">
            {t("subscriptionPlan.form.maxSeatsHint")}
          </span>
        </Label>
        <Input
          id="maxSeats"
          name="maxSeats"
          type="number"
          min="1"
          defaultValue={subscriptionPlan?.maxSeats ?? undefined}
          placeholder={t("subscriptionPlan.form.maxSeatsPlaceholder")}
          className="w-full"
        />
      </div>

      {/* BUTTONS */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-divider">
        {onCancel && (
          <Button
            type="button"
            variant="outlined"
            onClick={onCancel}
            disabled={isLoading}
          >
            {t("common.cancel")}
          </Button>
        )}
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? t("subscriptionPlan.form.saving")
            : isEdit
              ? t("subscriptionPlan.form.saveChanges")
              : t("subscriptionPlan.form.createNew")}
        </Button>
      </div>
    </form>
  );
}

export default SubscriptionPlanForm;
