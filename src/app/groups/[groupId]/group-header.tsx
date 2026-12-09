'use client'

import { GroupTabs } from '@/app/groups/[groupId]/group-tabs'
import { ShareButton } from '@/app/groups/[groupId]/share-button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { trpc } from '@/trpc/client'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState } from 'react'
import { useCurrentGroup } from './current-group-context'

export const GroupHeader = () => {
  const { isLoading, groupId, group } = useCurrentGroup()
  const t = useTranslations('GroupHeader')
  const { toast } = useToast()
  const utils = trpc.useUtils()
  const setClosedMutation = trpc.groups.setClosed.useMutation()
  const [isCloseDialogOpen, setIsCloseDialogOpen] = useState(false)

  const setClosed = async (isClosed: boolean) => {
    try {
      await setClosedMutation.mutateAsync({ groupId, isClosed })
      await utils.groups.get.invalidate({ groupId })
      if (isClosed) setIsCloseDialogOpen(false)
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description:
          error instanceof Error ? error.message : t('errorDescription'),
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="flex flex-col justify-between gap-3">
      <h1 className="font-bold text-2xl">
        <Link href={`/groups/${groupId}`}>
          {isLoading ? (
            <Skeleton className="mt-1.5 mb-1.5 h-5 w-32" />
          ) : (
            <div className="flex">{group.name}</div>
          )}
        </Link>
      </h1>

      <div className="flex gap-2 justify-between">
        <GroupTabs groupId={groupId} />
        {group && <ShareButton group={group} />}
      </div>

      {group && !group.isClosed && (
        <div className="flex justify-end">
          <Dialog open={isCloseDialogOpen} onOpenChange={setIsCloseDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">{t('close')}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>{t('confirmTitle')}</DialogTitle>
              <DialogDescription>{t('confirmDescription')}</DialogDescription>
              <DialogFooter>
                <Button
                  variant="destructive"
                  disabled={setClosedMutation.isPending}
                  onClick={() => setClosed(true)}
                >
                  {t('confirm')}
                </Button>
                <DialogClose asChild>
                  <Button variant="secondary">{t('cancel')}</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {group?.isClosed && (
        <Alert>
          <AlertTitle>{t('alertTitle')}</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{t('alertDescription')}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={setClosedMutation.isPending}
              onClick={() => setClosed(false)}
            >
              {t('reopen')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
