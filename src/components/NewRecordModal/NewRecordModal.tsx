import { HuntAnalyserTab } from '@/components/NewRecordModal/HuntAnalyserTab'
import { ManualTab } from '@/components/NewRecordModal/ManualTab'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { HuntRecord } from '@/types'

interface NewRecordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingRecords: HuntRecord[]
  onSave: (records: HuntRecord[], forceIds: string[]) => void
  // Set when editing a creature's record from the table; saving overwrites it.
  editRecord?: HuntRecord | null
}

export function NewRecordModal({
  open,
  onOpenChange,
  existingRecords,
  onSave,
  editRecord,
}: NewRecordModalProps) {
  function handleSave(records: HuntRecord[], forceIds: string[]) {
    onSave(records, forceIds)
    onOpenChange(false)
  }

  function handleCancel() {
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editRecord ? `Edit record: ${editRecord.monsterName}` : 'New record'}
          </DialogTitle>
        </DialogHeader>

        {/* Keyed so every opening starts from fresh defaults. */}
        {open && (
          <Tabs key={editRecord?.id ?? 'new'} defaultValue="hunt-analyser">
            <TabsList className="w-full">
              <TabsTrigger value="hunt-analyser">Hunt Analyser</TabsTrigger>
              <TabsTrigger value="manual">Manual</TabsTrigger>
            </TabsList>
            <TabsContent value="hunt-analyser" className="pt-3">
              <HuntAnalyserTab
                existingRecords={existingRecords}
                editRecord={editRecord}
                onSave={handleSave}
                onCancel={handleCancel}
              />
            </TabsContent>
            <TabsContent value="manual" className="pt-3">
              <ManualTab
                existingRecords={existingRecords}
                editRecord={editRecord}
                onSave={(record, forceIds) => handleSave([record], forceIds)}
                onCancel={handleCancel}
              />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
