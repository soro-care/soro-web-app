import { IsBoolean } from 'class-validator';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators';
import { JwtAuthGuard } from '../auth/guards';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { PaginationDto } from '../../common/pagination.dto';
import {
  AddEchoCommentDto,
  CircleInviteAnswerDto,
  CreateCircleDto,
  CreateEchoDto,
  GetEchoesQueryDto,
  GetRoomStatsQueryDto,
  LikeEchoDto,
  ModerateEchoDto,
  ReportEchoDto,
  ShareEchoDto,
} from './dto';
import { EchoService } from './echo.service';
class BuddyAnswerDto {
  @IsBoolean() accepted: boolean;
}
@ApiTags('Echo')
@ApiBearerAuth('JWT-auth')
@Controller('echo')
@UseGuards(JwtAuthGuard)
export class EchoController {
  constructor(private readonly echo: EchoService) {}
  @Put('moderation/:id')
  @UseGuards(SuperAdminGuard)
  moderation(
    @Param('id') id: string,
    @Body() dto: ModerateEchoDto,
    @CurrentUser('id') actor: string,
  ) {
    return this.echo.moderateEcho(actor, id, dto);
  }
  @Get('identity') async identity(@CurrentUser('id') user: string) {
    const p = await this.echo.identity(user);
    return { id: p.id, alias: p.alias };
  }
  @Post('share') create(@Body() dto: CreateEchoDto, @CurrentUser('id') user: string) {
    return this.echo.createEcho(dto, user);
  }
  @Get('room/:room') room(
    @Param('room') room: string,
    @Query() q: GetEchoesQueryDto,
    @CurrentUser('id') user: string,
  ) {
    return this.echo.getEchoesByRoom(room, q, user);
  }
  @Get('story/:id') story(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.getEchoById(id, user);
  }
  @Get('search') search(@Query() q: GetEchoesQueryDto, @CurrentUser('id') user: string) {
    return this.echo.searchEchoes(q, user);
  }
  @Get('room/:room/related') related(@Param('room') room: string, @CurrentUser('id') user: string) {
    return this.echo.getRelatedStories(room, user);
  }
  @Get('stats') stats(@Query() q: GetRoomStatsQueryDto) {
    return this.echo.getRoomsStats(q);
  }
  @Post('like')
  @HttpCode(200)
  like(@Body() dto: LikeEchoDto, @CurrentUser('id') user: string) {
    return this.echo.likeEcho(dto, user);
  }
  @Post('comment') comment(@Body() dto: AddEchoCommentDto, @CurrentUser('id') user: string) {
    return this.echo.addComment(dto, user);
  }
  @Get('comments/:id') comments(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Query() q: PaginationDto,
  ) {
    return this.echo.getComments(id, user, q);
  }
  @Get('story/:id/comments') storyComments(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Query() q: PaginationDto,
  ) {
    return this.echo.getComments(id, user, q);
  }
  @Post('track-share') share(@Body() dto: ShareEchoDto, @CurrentUser('id') user: string) {
    return this.echo.trackShare(dto, user);
  }
  @Post('report') report(@Body() dto: ReportEchoDto, @CurrentUser('id') user: string) {
    return this.echo.reportEcho(dto, user);
  }
  @Get('flagged') @UseGuards(SuperAdminGuard) flagged(
    @Query() q: PaginationDto,
    @CurrentUser('id') actor: string,
  ) {
    return this.echo.getFlaggedStories(q, actor);
  }
  @Get('admin/flagged') @UseGuards(SuperAdminGuard) adminFlagged(
    @Query() q: PaginationDto,
    @CurrentUser('id') actor: string,
  ) {
    return this.echo.getFlaggedStories(q, actor);
  }
  @Put('moderate/:id') @UseGuards(SuperAdminGuard) moderate(
    @Param('id') id: string,
    @Body() dto: ModerateEchoDto,
    @CurrentUser('id') actor: string,
  ) {
    return this.echo.moderateEcho(actor, id, dto);
  }
  @Put('admin/moderate/:id') @UseGuards(SuperAdminGuard) adminModerate(
    @Param('id') id: string,
    @Body() dto: ModerateEchoDto,
    @CurrentUser('id') actor: string,
  ) {
    return this.echo.moderateEcho(actor, id, dto);
  }
  @Post('blocks/:id') block(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.block(user, id);
  }
  @Delete('blocks/:id') unblock(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.unblock(user, id);
  }
  @Get('blocks') blocks(@CurrentUser('id') user: string) {
    return this.echo.blocks(user);
  }
  @Get('circles') circles(@CurrentUser('id') user: string) {
    return this.echo.circles(user);
  }
  @Post('circles') createCircle(@CurrentUser('id') user: string, @Body() dto: CreateCircleDto) {
    return this.echo.createCircle(user, dto);
  }
  @Get('circle-invites') circleInvites(@CurrentUser('id') user: string) {
    return this.echo.circleInvites(user);
  }
  @Put('circle-invites/:id') answerCircleInvite(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Body() dto: CircleInviteAnswerDto,
  ) {
    return this.echo.answerCircleInvite(user, id, dto);
  }
  @Post('circles/:id/join') join(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.join(user, id);
  }
  @Post('circles/:id/invites/:targetId') inviteCircleMember(
    @Param('id') id: string,
    @Param('targetId') targetId: string,
    @CurrentUser('id') user: string,
  ) {
    return this.echo.inviteCircleMember(user, id, targetId);
  }
  @Delete('circles/:id/join') leave(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.leave(user, id);
  }
  @Get('circles/:id/stories') circleStories(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Query() q: GetEchoesQueryDto,
  ) {
    return this.echo.list(q, user, undefined, id);
  }
  @Post('circles/:id/stories') circleStory(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Body() dto: CreateEchoDto,
  ) {
    return this.echo.createEcho(dto, user, id);
  }

  @Get('circles/:id/members') members(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.members(user, id);
  }
  @Get('buddies') buddies(@CurrentUser('id') user: string) {
    return this.echo.buddies(user);
  }
  @Post('buddies/:id') invite(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.invite(user, id);
  }
  @Put('buddies/:id') answer(
    @Param('id') id: string,
    @CurrentUser('id') user: string,
    @Body() dto: BuddyAnswerDto,
  ) {
    return this.echo.answerInvite(user, id, dto.accepted);
  }
  @Delete('buddies/:id') removeBuddy(@Param('id') id: string, @CurrentUser('id') user: string) {
    return this.echo.removeBuddy(user, id);
  }
}
