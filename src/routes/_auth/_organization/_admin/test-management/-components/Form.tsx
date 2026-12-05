import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../../../../../components/ui/Button";
import Input from "../../../../../../components/ui/Input";
import Label from "../../../../../../components/ui/Label";
import Select from "../../../../../../components/ui/Select";
import Tabs from "../../../../../../components/ui/Tabs";
import Tab from "../../../../../../components/ui/Tabs/Tab";
import TabContent from "../../../../../../components/ui/Tabs/TabContent";

import type {
  ItemOrderPolicy,
  MinimumEducation,
  PausePolicy,
  ResultAccessLevel,
  ResultViewType,
  ScoringMode,
  TestCategory,
  TestDefinition,
  TestDefinitionCreatePayload,
  TestPurpose,
  TestStatus,
} from "../-api/test-definitions.type";
import {
  useCreateTestDefinition,
  useUpdateTestDefinition,
} from "../-api/test-definitions.query";
import Textarea from "../../../../../../components/ui/Textarea";
import Checkbox from "../../../../../../components/ui/Checkbox";
import toast from "../../../../../../components/ui/Toast";

interface Props {
  testDefinition?: TestDefinition;
  onSuccessCallback?: () => void;
  onCancel?: () => void;
}

function TestDefinitionForm({
  testDefinition,
  onCancel,
  onSuccessCallback,
}: Props) {
  const { t } = useTranslation();
  const isEdit = Boolean(testDefinition);
  const [activeTab, setActiveTab] = useState<string>("katalog");

  const createMutation = useCreateTestDefinition();
  const updateMutation = useUpdateTestDefinition();
  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const code = (formData.get("code") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const shortName = (formData.get("shortName") as string)?.trim();
    const category = formData.get("category") as TestCategory;
    const version = (formData.get("version") as string)?.trim();
    const status = (formData.get("status") as TestStatus) || "DRAFT";
    const description = (formData.get("description") as string)?.trim();
    const instructions = (formData.get("instructions") as string)?.trim();
    const purposes = formData.getAll("purposes") as TestPurpose[];
    const language = (formData.get("language") as string)?.trim() || "id";
    const minEducation =
      (formData.get("minEducation") as MinimumEducation) || null;
    const ageMin = formData.get("targetAgeMin")
      ? Number(formData.get("targetAgeMin"))
      : null;
    const ageMax = formData.get("targetAgeMax")
      ? Number(formData.get("targetAgeMax"))
      : null;
    const tags = ((formData.get("tags") as string) || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const totalItems = Number(formData.get("totalItems") || 0);
    const totalDurationSeconds = formData.get("totalDurationSeconds")
      ? Number(formData.get("totalDurationSeconds"))
      : null;
    const estimatedMinutes = Number(formData.get("estimatedMinutes") || 0);
    const disconnectGraceSeconds = Number(
      formData.get("disconnectGraceSeconds") || 120,
    );
    const pausePolicy = formData.get("pausePolicy") as PausePolicy;
    const itemOrderPolicy = formData.get("itemOrderPolicy") as ItemOrderPolicy;

    let config: Record<string, any> = {};
    const configRaw = ((formData.get("config") as string) || "").trim();
    if (configRaw) {
      try {
        config = JSON.parse(configRaw);
      } catch {
        toast.error(t("testManagement.form.errors.invalidConfigJson"));
        return;
      }
    }

    const scoringMode = formData.get("scoringMode") as ScoringMode;
    const scorerKey = (formData.get("scorerKey") as string)?.trim();
    const resultViewType = formData.get("resultViewType") as ResultViewType;
    const resultAccessLevel = formData.get(
      "resultAccessLevel",
    ) as ResultAccessLevel;
    const requiredFeature = (formData.get("requiredFeature") as string)?.trim();

    let scoringConfig: Record<string, any> = {};
    const scoringConfigRaw = (
      (formData.get("scoringConfig") as string) || ""
    ).trim();
    if (scoringConfigRaw) {
      try {
        scoringConfig = JSON.parse(scoringConfigRaw);
      } catch {
        toast.error(t("testManagement.form.errors.invalidScoringConfigJson"));
        return;
      }
    }

    const payload: TestDefinitionCreatePayload = {
      code,
      name,
      shortName,
      category,
      description,
      instructions,
      purposes,
      version,
      status,
      language,
      minEducation,
      targetAge: { min: ageMin, max: ageMax },
      tags,
      totalItems,
      totalDurationSeconds,
      estimatedMinutes,
      disconnectGraceSeconds,
      pausePolicy,
      itemOrderPolicy,
      config,
      scoringMode,
      scorerKey,
      scoringConfig,
      resultViewType,
      resultAccessLevel,
      requiredFeature,
    };

    if (isEdit && testDefinition?.id) {
      const { code: _c, ...updatePayload } = payload;
      updateMutation.mutate(
        { id: testDefinition.id, payload: updatePayload },
        { onSuccess: onSuccessCallback },
      );
    } else {
      createMutation.mutate(payload, { onSuccess: onSuccessCallback });
    }
  };

  const purposes = testDefinition?.purposes || ["SELF_DISCOVERY"];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      {/* HEADER TABS */}
      <div className="px-4 pt-4 pb-2 border-b border-divider">
        <Tabs value={activeTab} onChange={setActiveTab}>
          <Tab value="katalog" label={t("testManagement.form.tabs.catalog")} />
          <Tab
            value="pengerjaan"
            label={t("testManagement.form.tabs.execution")}
          />
          <Tab value="hasil" label={t("testManagement.form.tabs.scoring")} />
        </Tabs>
      </div>

      <div className="px-4 flex-1 overflow-y-auto">
        {/* TAB 1: KATALOG (Informasi Dasar) */}
        <TabContent
          value="katalog"
          activeValue={activeTab}
          keepMounted
          className="space-y-4 h-[calc(100dvh-333px)]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label
                htmlFor="code"
                required
                tooltip={t("testManagement.form.fields.codeTooltip")}
              >
                {t("testManagement.form.fields.code")}
              </Label>
              <Input
                id="code"
                name="code"
                type="text"
                required
                defaultValue={testDefinition?.code}
                placeholder={t("testManagement.form.fields.codePlaceholder")}
                disabled={isEdit}
                className="w-full uppercase"
              />
            </div>
            <div>
              <Label
                htmlFor="version"
                required
                tooltip={t("testManagement.form.fields.versionTooltip")}
              >
                {t("testManagement.form.fields.version")}
              </Label>
              <Input
                id="version"
                name="version"
                type="text"
                required
                defaultValue={testDefinition?.version || "1.0.0"}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label
                htmlFor="name"
                required
                tooltip={t("testManagement.form.fields.nameTooltip")}
              >
                {t("testManagement.form.fields.name")}
              </Label>
              <Input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={testDefinition?.name}
                placeholder={t("testManagement.form.fields.namePlaceholder")}
                className="w-full"
              />
            </div>
            <div>
              <Label
                htmlFor="shortName"
                required
                tooltip={t("testManagement.form.fields.shortNameTooltip")}
              >
                {t("testManagement.form.fields.shortName")}
              </Label>
              <Input
                id="shortName"
                name="shortName"
                type="text"
                required
                defaultValue={testDefinition?.shortName}
                placeholder={t(
                  "testManagement.form.fields.shortNamePlaceholder",
                )}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label
                htmlFor="category"
                required
                tooltip={t("testManagement.form.fields.categoryTooltip")}
              >
                {t("testManagement.form.fields.category")}
              </Label>
              <Select
                id="category"
                name="category"
                required
                defaultValue={testDefinition?.category || ""}
                className="w-full"
              >
                <option value="" disabled>
                  {t("testManagement.form.fields.categoryPlaceholder")}
                </option>
                <option value="ABILITY">
                  {t("testManagement.categories.ABILITY")}
                </option>
                <option value="PERSONALITY_SCALE">
                  {t("testManagement.categories.PERSONALITY_SCALE")}
                </option>
                <option value="PERSONALITY_FORCED_CHOICE">
                  {t("testManagement.categories.PERSONALITY_FORCED_CHOICE")}
                </option>
                <option value="INTEREST">
                  {t("testManagement.categories.INTEREST")}
                </option>
                <option value="SPEED_ENDURANCE">
                  {t("testManagement.categories.SPEED_ENDURANCE")}
                </option>
                <option value="PROJECTIVE">
                  {t("testManagement.categories.PROJECTIVE")}
                </option>
                <option value="MANAGEMENT">
                  {t("testManagement.categories.MANAGEMENT")}
                </option>
              </Select>
            </div>
            <div>
              <Label
                htmlFor="status"
                required
                tooltip={t("testManagement.form.fields.statusTooltip")}
              >
                {t("testManagement.form.fields.status")}
              </Label>
              <Select
                id="status"
                name="status"
                required
                disabled
                defaultValue={testDefinition?.status || "DRAFT"}
                className="w-full"
              >
                <option value="DRAFT">DRAFT</option>
              </Select>
            </div>
          </div>

          <div>
            <Label
              htmlFor="description"
              tooltip={t("testManagement.form.fields.descriptionTooltip")}
            >
              {t("testManagement.form.fields.description")}
            </Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={testDefinition?.description}
              rows={3}
              className="w-full"
            />
          </div>

          <div>
            <Label
              htmlFor="instructions"
              tooltip={t("testManagement.form.fields.instructionsTooltip")}
            >
              {t("testManagement.form.fields.instructions")}
            </Label>
            <Textarea
              id="instructions"
              name="instructions"
              defaultValue={testDefinition?.instructions}
              rows={3}
              className="w-full"
            />
          </div>

          <div>
            <Label tooltip={t("testManagement.form.fields.purposesTooltip")}>
              {t("testManagement.form.fields.purposes")}
            </Label>
            <div className="flex items-center gap-4">
              <Checkbox
                name="purposes"
                sizes="lg"
                value="SELF_DISCOVERY"
                defaultChecked={purposes.includes("SELF_DISCOVERY")}
                label={t("testManagement.form.fields.purposeSelfDiscovery")}
              />
              <Checkbox
                name="purposes"
                sizes="lg"
                value="RECRUITMENT"
                defaultChecked={purposes.includes("RECRUITMENT")}
                label={t("testManagement.form.fields.purposeRecruitment")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label
                htmlFor="language"
                tooltip={t("testManagement.form.fields.languageTooltip")}
              >
                {t("testManagement.form.fields.language")}
              </Label>
              <Input
                id="language"
                name="language"
                type="text"
                defaultValue={testDefinition?.language || "id"}
                placeholder={t(
                  "testManagement.form.fields.languagePlaceholder",
                )}
                className="w-full"
              />
            </div>
            <div>
              <Label
                htmlFor="minEducation"
                tooltip={t("testManagement.form.fields.minEducationTooltip")}
              >
                {t("testManagement.form.fields.minEducation")}
              </Label>
              <Select
                id="minEducation"
                name="minEducation"
                defaultValue={testDefinition?.minEducation || ""}
                className="w-full"
              >
                <option value="">
                  {t("testManagement.form.fields.minEducationPlaceholder")}
                </option>
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="D3">D3</option>
                <option value="S1">S1</option>
                <option value="S2">S2</option>
                <option value="S3">S3</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label
                htmlFor="targetAgeMin"
                tooltip={t("testManagement.form.fields.targetAgeMinTooltip")}
              >
                {t("testManagement.form.fields.targetAgeMin")}
              </Label>
              <Input
                id="targetAgeMin"
                name="targetAgeMin"
                type="number"
                min="0"
                defaultValue={testDefinition?.targetAge?.min ?? ""}
                placeholder={t(
                  "testManagement.form.fields.targetAgeMinPlaceholder",
                )}
                className="w-full"
              />
            </div>
            <div>
              <Label
                htmlFor="targetAgeMax"
                tooltip={t("testManagement.form.fields.targetAgeMaxTooltip")}
              >
                {t("testManagement.form.fields.targetAgeMax")}
              </Label>
              <Input
                id="targetAgeMax"
                name="targetAgeMax"
                type="number"
                min="0"
                defaultValue={testDefinition?.targetAge?.max ?? ""}
                placeholder={t(
                  "testManagement.form.fields.targetAgeMaxPlaceholder",
                )}
                className="w-full"
              />
            </div>
            <div>
              <Label
                htmlFor="tags"
                tooltip={t("testManagement.form.fields.tagsTooltip")}
              >
                {t("testManagement.form.fields.tags")}
              </Label>
              <Input
                id="tags"
                name="tags"
                type="text"
                defaultValue={testDefinition?.tags?.join(", ") ?? ""}
                placeholder={t("testManagement.form.fields.tagsPlaceholder")}
                className="w-full"
              />
            </div>
          </div>
        </TabContent>

        {/* TAB 2: PENGERJAAN */}
        <TabContent
          value="pengerjaan"
          activeValue={activeTab}
          keepMounted
          className="space-y-4 h-[calc(100dvh-333px)]"
        >
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="totalItems"
                  tooltip={t("testManagement.form.fields.totalItemsTooltip")}
                >
                  {t("testManagement.form.fields.totalItems")}
                </Label>
                <Input
                  id="totalItems"
                  name="totalItems"
                  type="number"
                  min="0"
                  defaultValue={testDefinition?.totalItems || 0}
                  className="w-full"
                />
              </div>
              <div>
                <Label
                  htmlFor="totalDurationSeconds"
                  tooltip={t(
                    "testManagement.form.fields.totalDurationSecondsTooltip",
                  )}
                >
                  {t("testManagement.form.fields.totalDurationSeconds")}
                </Label>
                <Input
                  id="totalDurationSeconds"
                  name="totalDurationSeconds"
                  type="number"
                  min="0"
                  defaultValue={testDefinition?.totalDurationSeconds ?? ""}
                  placeholder={t(
                    "testManagement.form.fields.totalDurationSecondsPlaceholder",
                  )}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="estimatedMinutes"
                  tooltip={t(
                    "testManagement.form.fields.estimatedMinutesTooltip",
                  )}
                >
                  {t("testManagement.form.fields.estimatedMinutes")}
                </Label>
                <Input
                  id="estimatedMinutes"
                  name="estimatedMinutes"
                  type="number"
                  min="0"
                  defaultValue={testDefinition?.estimatedMinutes || 0}
                  className="w-full"
                />
              </div>
              <div>
                <Label
                  htmlFor="disconnectGraceSeconds"
                  tooltip={t(
                    "testManagement.form.fields.disconnectGraceSecondsTooltip",
                  )}
                >
                  {t("testManagement.form.fields.disconnectGraceSeconds")}
                </Label>
                <Input
                  id="disconnectGraceSeconds"
                  name="disconnectGraceSeconds"
                  type="number"
                  min="0"
                  defaultValue={testDefinition?.disconnectGraceSeconds ?? 120}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="pausePolicy"
                  tooltip={t("testManagement.form.fields.pausePolicyTooltip")}
                >
                  {t("testManagement.form.fields.pausePolicy")}
                </Label>
                <Select
                  id="pausePolicy"
                  name="pausePolicy"
                  defaultValue={testDefinition?.pausePolicy || "FREE"}
                  className="w-full rounded-2xl border border-divider text-text-primary px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-primary-main focus:ring-primary-main/20"
                >
                  <option value="FREE">
                    {t("testManagement.form.fields.pauseOptions.FREE")}
                  </option>
                  <option value="BETWEEN_SECTIONS_ONLY">
                    {t(
                      "testManagement.form.fields.pauseOptions.BETWEEN_SECTIONS_ONLY",
                    )}
                  </option>
                  <option value="NONE">
                    {t("testManagement.form.fields.pauseOptions.NONE")}
                  </option>
                </Select>
              </div>
              <div>
                <Label
                  htmlFor="itemOrderPolicy"
                  tooltip={t(
                    "testManagement.form.fields.itemOrderPolicyTooltip",
                  )}
                >
                  {t("testManagement.form.fields.itemOrderPolicy")}
                </Label>
                <Select
                  id="itemOrderPolicy"
                  name="itemOrderPolicy"
                  defaultValue={testDefinition?.itemOrderPolicy || "FIXED"}
                  className="w-full rounded-2xl border border-divider text-text-primary px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-primary-main focus:ring-primary-main/20"
                >
                  <option value="FIXED">
                    {t("testManagement.form.fields.orderOptions.FIXED")}
                  </option>
                  <option value="RANDOMIZED">
                    {t("testManagement.form.fields.orderOptions.RANDOMIZED")}
                  </option>
                </Select>
              </div>
            </div>

            <div>
              <Label
                htmlFor="config"
                tooltip={t("testManagement.form.fields.configTooltip")}
              >
                {t("testManagement.form.fields.config")}
              </Label>
              <Textarea
                id="config"
                name="config"
                defaultValue={
                  testDefinition?.config &&
                  Object.keys(testDefinition.config).length > 0
                    ? JSON.stringify(testDefinition.config, null, 2)
                    : ""
                }
                rows={4}
                placeholder={
                  '{\n  "requireGender": true,\n  "allowUnanswered": true,\n  "maxUnanswered": 29\n}'
                }
                className="w-full font-mono text-xs"
              />
            </div>
          </>
        </TabContent>

        {/* TAB 3: HASIL & SCORING */}
        <TabContent
          value="hasil"
          activeValue={activeTab}
          keepMounted
          className="space-y-4 h-[calc(100dvh-333px)]"
        >
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="scoringMode"
                  tooltip={t("testManagement.form.fields.scoringModeTooltip")}
                >
                  {t("testManagement.form.fields.scoringMode")}
                </Label>
                <Select
                  id="scoringMode"
                  name="scoringMode"
                  defaultValue={testDefinition?.scoringMode || "AUTO"}
                  className="w-full rounded-2xl border border-divider text-text-primary px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-primary-main focus:ring-primary-main/20"
                >
                  <option value="AUTO">
                    {t("testManagement.form.fields.scoringOptions.AUTO")}
                  </option>
                  <option value="MANUAL">
                    {t("testManagement.form.fields.scoringOptions.MANUAL")}
                  </option>
                  <option value="HYBRID">
                    {t("testManagement.form.fields.scoringOptions.HYBRID")}
                  </option>
                </Select>
              </div>
              <div>
                <Label
                  htmlFor="scorerKey"
                  tooltip={t("testManagement.form.fields.scorerKeyTooltip")}
                >
                  {t("testManagement.form.fields.scorerKey")}
                </Label>
                <Input
                  id="scorerKey"
                  name="scorerKey"
                  type="text"
                  defaultValue={testDefinition?.scorerKey}
                  placeholder={t(
                    "testManagement.form.fields.scorerKeyPlaceholder",
                  )}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label
                  htmlFor="resultViewType"
                  tooltip={t(
                    "testManagement.form.fields.resultViewTypeTooltip",
                  )}
                >
                  {t("testManagement.form.fields.resultViewType")}
                </Label>
                <Select
                  id="resultViewType"
                  name="resultViewType"
                  defaultValue={testDefinition?.resultViewType || "PROFILE"}
                  className="w-full rounded-2xl border border-divider text-text-primary px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-primary-main focus:ring-primary-main/20"
                >
                  <option value="RADAR">
                    {t("testManagement.form.fields.viewTypeOptions.RADAR")}
                  </option>
                  <option value="BAR">
                    {t("testManagement.form.fields.viewTypeOptions.BAR")}
                  </option>
                  <option value="PROFILE">
                    {t("testManagement.form.fields.viewTypeOptions.PROFILE")}
                  </option>
                  <option value="TYPE_CARD">
                    {t("testManagement.form.fields.viewTypeOptions.TYPE_CARD")}
                  </option>
                  <option value="IQ_CARD">
                    {t("testManagement.form.fields.viewTypeOptions.IQ_CARD")}
                  </option>
                  <option value="NARRATIVE_ONLY">
                    {t(
                      "testManagement.form.fields.viewTypeOptions.NARRATIVE_ONLY",
                    )}
                  </option>
                </Select>
              </div>
              <div>
                <Label
                  htmlFor="resultAccessLevel"
                  tooltip={t(
                    "testManagement.form.fields.resultAccessLevelTooltip",
                  )}
                >
                  {t("testManagement.form.fields.resultAccessLevel")}
                </Label>
                <Select
                  id="resultAccessLevel"
                  name="resultAccessLevel"
                  defaultValue={testDefinition?.resultAccessLevel}
                  className="w-full rounded-2xl border border-divider text-text-primary px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-primary-main focus:ring-primary-main/20"
                >
                  <option value="">
                    {t("testManagement.form.fields.accessOptions.NONE")}
                  </option>
                  <option value="STANDARD">
                    {t("testManagement.form.fields.accessOptions.STANDARD")}
                  </option>
                  <option value="RESTRICTED">
                    {t("testManagement.form.fields.accessOptions.RESTRICTED")}
                  </option>
                </Select>
              </div>
              <div>
                <Label
                  htmlFor="requiredFeature"
                  tooltip={t(
                    "testManagement.form.fields.requiredFeatureTooltip",
                  )}
                >
                  {t("testManagement.form.fields.requiredFeature")}
                </Label>
                <Input
                  id="requiredFeature"
                  name="requiredFeature"
                  type="text"
                  defaultValue={testDefinition?.requiredFeature}
                  placeholder={t(
                    "testManagement.form.fields.requiredFeaturePlaceholder",
                  )}
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <Label
                htmlFor="scoringConfig"
                tooltip={t("testManagement.form.fields.scoringConfigTooltip")}
              >
                {t("testManagement.form.fields.scoringConfig")}
              </Label>
              <Textarea
                id="scoringConfig"
                name="scoringConfig"
                defaultValue={
                  testDefinition?.scoringConfig &&
                  Object.keys(testDefinition.scoringConfig).length > 0
                    ? JSON.stringify(testDefinition.scoringConfig, null, 2)
                    : ""
                }
                rows={8}
                placeholder={
                  '{\n  "method": "BINARY_MULTI_SCALE",\n  "totalItems": 566,\n  "genderDependent": true\n}'
                }
                className="w-full font-mono text-xs"
              />
            </div>
          </>
        </TabContent>
      </div>

      {/* FOOTER BUTTONS */}
      <div className="flex items-center justify-end gap-3 p-4 border-t border-divider">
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
            ? t("testManagement.form.buttons.saving")
            : isEdit
              ? t("testManagement.form.buttons.saveChanges")
              : t("testManagement.form.buttons.create")}
        </Button>
      </div>
    </form>
  );
}

export default TestDefinitionForm;
