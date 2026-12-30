import { PipelineStageConfig } from '@/components/KAHE/PipelineKanbanBoard';

export interface MasterPipelineStage extends PipelineStageConfig {
    id?: string | number;
    active: boolean;
}

export const extractMasterStageList = (res: any): any[] => {
    const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
    return Array.isArray(list) ? list : [];
};

const masterStageName = (item: any): string =>
    String(item?.name || item?.stageName || item?.stage_name || '').trim();

const isInactiveStage = (item: any): boolean =>
    item?.active === false ||
    item?.isActive === false ||
    item?.is_active === false ||
    String(item?.status || '').trim().toLowerCase() === 'inactive';

const stageSequence = (item: any): number | null => {
    const raw = item?.sequence ?? item?.order ?? item?.sort_order;
    if (raw === '' || raw === null || raw === undefined) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
};

/** Build kanban columns from the master stages API response, ordered by sequence. */
export const mapMasterPipelineStages = (list: any[]): MasterPipelineStage[] => {
    const seen = new Set<string>();
    return (Array.isArray(list) ? list : [])
        .map((item, index) => ({
            key: masterStageName(item),
            label: masterStageName(item),
            id: item?.id,
            active: !isInactiveStage(item),
            seq: stageSequence(item),
            index,
        }))
        .filter((stage) => {
            if (!stage.label) return false;
            const identity = stage.id != null && stage.id !== '' ? `id:${stage.id}` : `name:${stage.label.toLowerCase()}`;
            if (seen.has(identity)) return false;
            seen.add(identity);
            return true;
        })
        .sort((a, b) => {
            if (a.seq != null && b.seq != null && a.seq !== b.seq) return a.seq - b.seq;
            if (a.seq != null && b.seq == null) return -1;
            if (a.seq == null && b.seq != null) return 1;
            return a.index - b.index;
        })
        .map(({ key, label, id, active }) => ({ key, label, id, active }));
};

const contactStageName = (row: any): string => {
    const raw =
        row?.admissionStage ??
        row?.admission_stage ??
        row?.status ??
        '';
    if (typeof raw === 'object' && raw) {
        return String(raw.name || raw.stageName || raw.stage_name || raw.status || '').trim();
    }
    return String(raw || '').trim();
};

const contactStageId = (row: any): string | number | null => {
    const fromObject =
        typeof row?.admissionStage === 'object' && row?.admissionStage
            ? row.admissionStage.id
            : typeof row?.admission_stage === 'object' && row?.admission_stage
                ? row.admission_stage.id
                : null;
    return row?.admissionStageId ?? row?.admission_stage_id ?? fromObject ?? null;
};

/** Match a contact to one of the master-stage kanban columns. */
export const resolveKanbanStage = (row: any, stages: MasterPipelineStage[]): string => {
    const stageId = contactStageId(row);
    if (stageId != null && stageId !== '') {
        const byId = stages.find((stage) => stage.id != null && String(stage.id) === String(stageId));
        if (byId) return byId.key;
    }

    const name = contactStageName(row);
    if (name) {
        const byName = stages.find((stage) => stage.key.toLowerCase() === name.toLowerCase());
        if (byName) return byName.key;
        return name;
    }

    return stages[0]?.key || '';
};

/** Active master stages, plus inactive stages that still have contacts on the board. */
export const visiblePipelineStages = (
    stages: MasterPipelineStage[],
    items: { stage: string }[]
): PipelineStageConfig[] => {
    const used = new Set(items.map((item) => String(item.stage || '').toLowerCase()));
    const visible = stages.filter((stage) => stage.active || used.has(stage.key.toLowerCase()));
    const source = visible.length > 0 ? visible : stages;
    return source.map(({ key, label }) => ({ key, label }));
};
