"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormFrame } from "@/components/form-frame";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type {
  Campaign,
  DedupField,
  FieldMapping,
  SubmittedValues,
  Target,
  TestResult,
} from "@/lib/campaign";
import type { HtmlField } from "@/lib/html-file";

type Choice = Target | "NONE";

const TEXT_TYPES = ["text", "tel", "email", "number", "search", "textarea"];
const canBeContact = (field: HtmlField) => !field.options && TEXT_TYPES.includes(field.type);

/** 입력칸 연결 → 테스트 신청 → 배포 */
export function DraftEditor({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id, htmlFile } = campaign;
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(
      htmlFile.fields.map(({ key }) => [
        key,
        campaign.mapping.find((m) => m.key === key)?.target ?? "NONE",
      ]),
    ),
  );
  const [dedupField, setDedupField] = useState<DedupField | null>(campaign.dedupField);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [mappingMessage, setMappingMessage] = useState("");
  const [testError, setTestError] = useState("");
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [publishError, setPublishError] = useState("");
  const testFeedback = useRef<HTMLDivElement>(null);

  // 폼이 길면 결과가 화면 밖에 있어서 보이는 곳으로 옮긴다.
  useEffect(() => {
    if (testError || testResult) {
      testFeedback.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [testError, testResult]);

  const targets = Object.values(choices);
  const contacts = (["PHONE", "EMAIL"] as const).filter((target) => targets.includes(target));
  const ignored = htmlFile.fields.filter(({ key }) => choices[key] === "NONE");
  const canTest = !dirty && campaign.dedupField !== null;
  const canPublish = !dirty && campaign.testedAt !== null;

  function applyChoices(next: Record<string, Choice>) {
    const nextTargets = Object.values(next);
    setChoices(next);
    // 고른 중복 기준이 더는 연결되어 있지 않으면 남은 연락 수단으로 바꾼다.
    if (!dedupField || !nextTargets.includes(dedupField)) {
      setDedupField(
        nextTargets.includes("PHONE") ? "PHONE" : nextTargets.includes("EMAIL") ? "EMAIL" : null,
      );
    }
    setDirty(true);
    setMappingMessage("");
  }

  function handleChoose(key: string, choice: Choice) {
    const next = { ...choices, [key]: choice };
    // 이름, 연락처, 이메일은 한 칸에만 연결한다.
    if (choice !== "NONE" && choice !== "EXTRA") {
      for (const other of Object.keys(next)) {
        if (other !== key && next[other] === choice) next[other] = "NONE";
      }
    }
    applyChoices(next);
  }

  function handleKeepAll() {
    applyChoices(
      Object.fromEntries(
        Object.entries(choices).map(([key, choice]) => [key, choice === "NONE" ? "EXTRA" : choice]),
      ),
    );
  }

  async function handleSaveMapping() {
    const mapping = Object.entries(choices)
      .filter(([, target]) => target !== "NONE")
      .map(([key, target]) => ({ key, target }) as FieldMapping);
    setPending(true);
    try {
      await callApi(`/campaigns/${id}/mapping`, "PUT", { mapping, dedupField });
      setDirty(false);
      setTestResult(null);
      setTestError("");
      setMappingMessage("저장했습니다. 아래에서 테스트 신청을 해 주세요.");
      router.refresh();
    } catch (error) {
      setMappingMessage(messageOf(error));
    }
    setPending(false);
  }

  const handleTest = useCallback(
    async (values: SubmittedValues) => {
      setTestError("");
      setTestResult(null);
      try {
        setTestResult(
          await callApi<TestResult>(`/campaigns/${id}/test-submission`, "POST", { values }),
        );
        router.refresh();
      } catch (error) {
        setTestError(messageOf(error));
      }
    },
    [id, router],
  );

  async function handlePublish() {
    setPending(true);
    setPublishError("");
    try {
      await callApi(`/campaigns/${id}/publish`, "POST");
      router.push(`/admin/campaigns/${id}/links`);
    } catch (error) {
      setPublishError(messageOf(error));
      setPending(false);
    }
  }

  return (
    <>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">2. 입력칸 연결</h2>
        <p className="text-sm text-muted-foreground">
          입력칸마다 명단의 어떤 항목에 저장할지 골라 주세요. 앱이 미리 고른 것도 맞는지 확인해
          주세요.
        </p>
        <ul className="divide-y rounded-xl border">
          {htmlFile.fields.map((field) => (
            <li key={field.key} className="grid gap-2 p-4 sm:grid-cols-2 sm:items-center">
              <label htmlFor={`target-${field.key}`} className="min-w-0 font-medium break-words">
                {field.label}
                {field.required && <span className="text-destructive"> (필수)</span>}
              </label>
              <NativeSelect
                id={`target-${field.key}`}
                value={choices[field.key]}
                onChange={(event) => handleChoose(field.key, event.target.value as Choice)}
              >
                {canBeContact(field) && (
                  <>
                    <option value="NAME">이름</option>
                    <option value="PHONE">연락처</option>
                    <option value="EMAIL">이메일</option>
                  </>
                )}
                <option value="EXTRA">추가 항목</option>
                <option value="NONE">저장 안 함</option>
              </NativeSelect>
            </li>
          ))}
        </ul>

        {ignored.length > 0 && (
          <div className="grid gap-2 rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
            <p>
              저장하지 않는 입력칸이 {ignored.length}개 있습니다. 배포한 뒤에는 바꿀 수 없습니다.
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-fit"
              onClick={handleKeepAll}
            >
              모두 추가 항목으로 저장
            </Button>
          </div>
        )}

        {contacts.length === 0 ? (
          <p className="text-sm text-destructive">
            연락처나 이메일을 입력칸에 연결해야 배포할 수 있습니다.
          </p>
        ) : (
          <fieldset className="grid gap-1">
            <legend className="text-sm font-medium">같은 사람인지 확인할 기준</legend>
            <p className="text-sm text-muted-foreground">
              이 값이 같으면 다시 신청해도 한 번만 저장하고, 신청할 때 꼭 입력받습니다.
            </p>
            <div className="flex gap-6">
              {contacts.map((target) => (
                <label key={target} className="flex h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="dedupField"
                    checked={dedupField === target}
                    onChange={() => {
                      setDedupField(target);
                      setDirty(true);
                      setMappingMessage("");
                    }}
                    className="size-5"
                  />
                  {target === "PHONE" ? "연락처" : "이메일"}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Button
          type="button"
          variant={dirty ? "default" : "outline"}
          disabled={pending || !dirty}
          className="h-12 w-full text-base sm:w-fit sm:px-6"
          onClick={handleSaveMapping}
        >
          연결 저장
        </Button>
        <p role="status" className="text-sm empty:hidden">
          {mappingMessage}
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-bold">3. 테스트 신청</h2>
        {canTest ? (
          <>
            <p className="text-sm text-muted-foreground">
              방문자가 볼 화면입니다. 직접 입력하고 신청 버튼을 눌러 주세요. 명단과 성과에는
              들어가지 않습니다.
            </p>
            <FormFrame
              src={`/api/campaigns/${id}/preview`}
              onSubmit={handleTest}
              className="h-[640px] w-full rounded-xl border sm:max-w-sm"
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {dirty
              ? "바꾼 연결을 저장하면 테스트할 수 있습니다."
              : "연락처나 이메일을 연결하고 저장하면 테스트할 수 있습니다."}
          </p>
        )}
        <div ref={testFeedback}>
          {testError && (
            <p role="alert" className="text-sm text-destructive">
              {testError}
            </p>
          )}
          {testResult && <TestResultView result={testResult} fields={htmlFile.fields} />}
        </div>
        {canPublish && !testResult && (
          <p className="text-sm text-emerald-800">테스트 신청에 성공했습니다.</p>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-bold">4. 배포</h2>
        <p className="text-sm text-muted-foreground">
          인스타그램, X, 유튜브, 스레드 링크를 만듭니다. 배포하면 이 캠페인의 폼은 바꿀 수 없습니다.
        </p>
        <Button
          type="button"
          disabled={pending || !canPublish}
          className="h-12 w-full text-base sm:w-fit sm:px-6"
          onClick={handlePublish}
        >
          배포하고 링크 만들기
        </Button>
        {!canPublish && (
          <p className="text-sm text-muted-foreground">
            테스트 신청에 성공하면 배포할 수 있습니다.
          </p>
        )}
        {publishError && (
          <p role="alert" className="text-sm text-destructive">
            {publishError}
          </p>
        )}
      </section>
    </>
  );
}

function TestResultView({ result, fields }: { result: TestResult; fields: HtmlField[] }) {
  const labelOf = (key: string) => fields.find((field) => field.key === key)?.label ?? key;
  const rows = [
    ["이름", result.name],
    ["연락처", result.phone],
    ["이메일", result.email],
    ...Object.entries(result.extra).map(([key, value]) => [
      labelOf(key),
      [value].flat().join(", "),
    ]),
  ].filter(([, value]) => value);

  return (
    <div role="status" className="grid gap-2 rounded-xl border border-emerald-600 p-4">
      <p className="font-medium text-emerald-800">성공! 실제 신청은 이렇게 저장됩니다.</p>
      <dl className="grid gap-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[6rem_1fr] gap-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
