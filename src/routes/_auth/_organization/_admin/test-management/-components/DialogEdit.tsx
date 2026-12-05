import { Edit, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import Dialog from "../../../../../../components/ui/Dialog";
import IconButton from "../../../../../../components/ui/IconButton";
import Skeleton from "../../../../../../components/ui/Skeleton";
import TestDefinitionForm from "./Form";
import { useGetTestDefinition } from "../-api/test-definitions.query";
import MenuItem from "../../../../../../components/ui/Menu/MenuItem";

const FieldSkeleton = ({
  labelWidth = 110,
  inputHeight = 42,
}: {
  labelWidth?: number;
  inputHeight?: number;
}) => (
  <div className="space-y-1.5">
    <Skeleton variant="rectangular" width={labelWidth} height={16} />
    <Skeleton variant="rounded" width="100%" height={inputHeight} />
  </div>
);

const FormSkeleton = () => (
  <div className="flex flex-col h-full">
    {/* HEADER TABS */}
    <div className="px-4 pt-4 pb-2 border-b border-divider flex items-center gap-2">
      <Skeleton variant="rounded" width={116} height={36} />
      <Skeleton variant="rounded" width={168} height={36} />
      <Skeleton variant="rounded" width={128} height={36} />
    </div>

    {/* TAB 1: KATALOG (Informasi Dasar) */}
    <div className="px-4 py-4 flex-1 overflow-y-auto space-y-4 h-[calc(100dvh-333px)]">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldSkeleton labelWidth={76} />
        <FieldSkeleton labelWidth={48} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldSkeleton labelWidth={132} />
        <FieldSkeleton labelWidth={124} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldSkeleton labelWidth={72} />
        <FieldSkeleton labelWidth={56} />
      </div>

      <FieldSkeleton labelWidth={120} inputHeight={82} />
      <FieldSkeleton labelWidth={108} inputHeight={82} />

      <div className="space-y-2">
        <Skeleton variant="rectangular" width={132} height={16} />
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Skeleton variant="rectangular" width={20} height={20} />
            <Skeleton variant="rectangular" width={92} height={16} />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton variant="rectangular" width={20} height={20} />
            <Skeleton variant="rectangular" width={82} height={16} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldSkeleton labelWidth={64} />
        <FieldSkeleton labelWidth={128} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FieldSkeleton labelWidth={104} />
        <FieldSkeleton labelWidth={108} />
        <FieldSkeleton labelWidth={140} />
      </div>
    </div>

    {/* FOOTER BUTTONS */}
    <div className="flex items-center justify-end gap-3 p-4 border-t border-divider">
      <Skeleton variant="rounded" width={156} height={40} />
    </div>
  </div>
);

const Content = ({ id }: { id: string }) => {
  const { data } = useGetTestDefinition(id);
  const testDefinition = data?.data;
  if (!testDefinition) return <FormSkeleton />;

  return (
    <TestDefinitionForm
      testDefinition={testDefinition.test}
      onSuccessCallback={() => close()}
    />
  );
};

function DialogEdit({ id }: { id: string }) {
  const { t } = useTranslation();

  return (
    <Dialog
      isDynamic={true}
      dismissible={false}
      trigger={(openDialog) => (
        <MenuItem
          iconStart={<Edit size={16} />}
          onClick={(e) => {
            close();
            openDialog(e);
          }}
        >
          {t("testManagement.actions.edit")}
        </MenuItem>
      )}
      maxWidth="4xl"
      scroll="paper"
    >
      {(close) => (
        <>
          <div className="p-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {t("testManagement.dialog.editTitle")}
            </h3>
            <IconButton variant="text" size="sm" onClick={close} color="error">
              <X size={20} />
            </IconButton>
          </div>
          <Content id={id} />
        </>
      )}
    </Dialog>
  );
}

export default DialogEdit;
