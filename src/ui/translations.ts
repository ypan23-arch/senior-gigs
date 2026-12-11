import { productCopy } from "./productCopy.ts";
import { plainChinese } from "./plainChinese.ts";
export type Language = "zh" | "en";
// Chinese copy is the stable source key. Unknown user-authored content is preserved.
const pairs = `
约|~
地图纠错|Fix map
路线暂不可用，请打开地图|Open map for directions
住处|Home
工作地点|Work
打开地图路线|Open directions
正在加载地图…|Loading map…
地图暂时无法加载，仍可打开路线|Map unavailable. You can still open directions.
从邀请开始|Start with your invitation
选一种工作|Choose a type of work
听一听工作|Listen to a job
看看工作详情|Open the job details
按自己的情况选|Choose what suits you
在这里看回复|Check for replies
点您的邀请入口，按页面提示加入。|Tap your invitation below and follow the steps to join.
按页面提示填写并确认，加入后继续认识各项功能。|Follow the steps to join. We will continue the guide once you are in.
直接点一个分类，下方就会换成这类工作。|Tap a category. The list will show that type of work.
点“找工作”，我们从工作列表开始。|Tap Jobs to start with the work list.
点这个喇叭，就能听这份工作的介绍。再点一次可以暂停。|Tap the speaker to hear about this job. Tap again to pause.
先点“找工作”，再试试卡片上的喇叭。|Tap Jobs, then try the speaker on a job card.
点“查看工作”，看看工钱、时间和地点；合适再报名。|Tap View job to check pay, time and location before applying.
点“找工作”，再打开一份工作的详情。|Tap Jobs, then open a job to see its details.
这里是工作的时间和地点；看清详情，合适再报名。|Here are the time and location. Check the details before applying.
在这里选时间、距离和工作条件，填写后点页面底部保存。|Choose your availability, distance and work needs. Save at the bottom when ready.
点“想怎么干”，设置时间、距离和您关心的工作条件。|Tap My needs to choose your availability, distance and work needs.
“待回复”是在等老板；“老板已同意”后，再查看工作安排。|Awaiting reply means you are waiting. Once Confirmed, check your work arrangements.
点“我的报名”，查看老板有没有回复。|Tap Applied to see whether the employer has replied.
先换个分类，或清空搜索，再看看工作。|Try another category or clear your search to see jobs.
想怎么干|My needs
我的报名|Applied
工钱|Pay
时间|Time
地点|Location
最远能去多远|Travel distance
下一步|Next
先看看，有什么工作|See what work is available
在“找工作”里挑一份，点“查看工作”，看清工钱、时间和地点。|Choose a job in Find work. Tap View job to check the pay, time and location.
按自己的情况来选|Find work that fits you
在“想怎么干”里选时间、距离和需要照顾的条件，再找适合自己的工作。|In My needs, choose your availability, travel distance and work needs.
听清楚，再报名|Listen first. Then apply.
点“听工作”就能听介绍。觉得合适，再打开工作详情，确认报名。|Tap Listen to job to hear the details. If it suits you, open the job and confirm your application.
报完名，来这里看回复|Check for a reply
在“我的报名”里查看进度。“待回复”是还在等；“老板已同意”后，再查看工作安排。|Check Applied for updates. Awaiting reply means you are still waiting. Once Confirmed, check your work arrangements.
看清详情，再确认报名|Check the details, then apply
等老板回复|Waiting for the employer
我都明白了，开始使用|Got it. Let's get started
跳过|Skip
工作列表结束|End of job list
返回我的报名|Back to applications
您关心的条件|Your work needs
更多工作说明|More job details
计件规则与工钱试算|Piecework rules & calculator
结算方式|Payment details
查看报名进度|View application progress

待回复|Awaiting reply
老板已同意|Confirmed
工作安排示例|Example booking
查看工作安排|View booking
查看位置|View location
地图预览|Map preview
工作地点|Work location
添加照片|Add photo
年龄|Age
性别|Gender
做过什么工作|Work experience
常用证件|Certificates
其他证书或手艺|Other certificates or skills
我不在乎距离|Any distance is fine
不限距离|Any distance
理货分拣|Stock & pack
两位老人在公园里一起看手机|Two older adults looking at a phone together in a park
听工作|Listen to job
工作语音播报|Job audio
暂停播报|Pause
继续播报|Resume
停止播报|Stop
正在准备|Preparing
再听一遍|Listen again
已暂停|Paused
正在播报工作|Reading job details
播报结束|Finished reading
当前浏览器不支持语音播报，请使用系统朗读功能。|This browser cannot read aloud. Try your device's read-aloud feature.
暂时无法播报，请重试或检查设备语音设置。|Audio could not start. Try again or check your device's speech settings.
老人在阳光下的公园里为朋友拍照|An older adult taking a friend's photo in a sunny park
关闭|Close
完成|Done
字大一点|Larger text
每天都可以|Any day works
请选您有空的日期。|Choose the days you are available.
请选您方便的时段。|Choose a time of day that works for you.
离家近的在前|Nearest first
按次时薪高的在前|Higher hourly rate first
符合想法的在前|Best matches first
恢复默认排序与筛选|Reset sort and filter
已撤回报名|Application withdrawn
已撤回，不用去上工。|Withdrawn. You do not need to attend.
已撤回。想做这份工作时，可以重新报名。|Withdrawn. You can apply again if you change your mind.
重新报名|Apply again
撤回报名|Withdraw application
撤回这份报名？|Withdraw this application?
撤回后就不再等待老板回复，也不用去上工。以后仍可重新报名。|You will no longer be waiting for a reply and do not need to attend. You can apply again later.
保留报名|Keep application
确认撤回|Confirm withdrawal
老板已经同意，请先联系协商。|The employer has already accepted. Please discuss any changes first.
报名已撤回，不能继续处理。|This application was withdrawn and cannot be advanced.
问问工作情况|Ask about this job
有事想商量|Discuss a change
这里还不能联系老板。先记下问题，请邀请您的朋友或社区工作人员帮忙询问。|This demo cannot contact employers. Save your question and ask the friend or community worker who invited you to help.
问题已保存在这台设备，尚未发送。|Your question is saved on this device. It has not been sent.
修改问题|Edit question
临时有事，想商量取消|Something came up. Can we discuss cancelling?
在哪里集合？|Where should we meet?
工钱怎么结？|How and when will I be paid?
这份活具体怎么做？|What exactly does the work involve?
能坐着做吗？|Can I do the work sitting down?
想问什么|Your question
请先写下想问的问题。|Please write your question first.
问题未能保存，请重试。|Your question could not be saved. Please try again.
保存问题|Save question
本机预览，暂不能用另一台手机扫码。|Local preview: this code cannot be opened on another phone yet.
请朋友用自己的手机，打开微信或相机扫码。|Ask your friend to scan this code using WeChat or the camera on their own phone.
搜索工作|Search jobs
排序与筛选|Sort & filter
已调整|Active
工作管理|Manage jobs
这些条件，请再确认|Check these conditions
还没有说明|Not yet specified
这些条件尚未确认，不能当作已经符合。|These conditions are unconfirmed, so they may not meet your needs.
已恢复上次未保存的填写|Your unfinished changes have been restored.
撤销这些修改|Discard changes
暂时无法保存草稿，离开前请完成保存。|Your draft could not be saved. Please finish saving before leaving.
年龄（选填）|Age (optional)
性别（选填）|Gender (optional)
社区中心|Community hub
社区功能|Community tools
邀请用户|Invite users
用户管理|Manage users
邀请新用户|Invite a new user
用户称呼|User's name
备注（选填）|Notes (optional)
生成邀请二维码|Create invitation QR code
邀请二维码|Invitation QR code
社区邀请二维码|Community invitation QR code
预览邀请|Preview invitation
本机演示：邀请和名单只保存在当前浏览器，暂不支持跨设备登记。|Local demo: invitations and users are saved in this browser only. Registration across devices is not available yet.
再邀请一位|Invite another user
查看用户名单|View user list
返回用户名单|Back to user list
用户资料|User details
保存修改|Save changes
已保存|Saved
归档用户|Archive user
恢复用户|Restore user
归档会停用尚未登记的邀请，记录可随时恢复。|Archiving disables an unused invitation. You can restore this record anytime.
恢复后，尚未登记的邀请可继续使用。|Restoring reactivates an unused invitation.
搜索用户|Search users
搜索称呼或备注|Search names or notes
用户状态|User status
待登记|Invited
已登记|Registered
已归档|Archived
用户人数|Users
邀请于|Invited
查看用户|View user
没有找到匹配的用户|No matching users
这里还没有用户|No users here yet
请填写称呼（最多24字），备注不超过200字。|Enter a name up to 24 characters and notes up to 200 characters.
找不到这位用户。|User not found.
雇主资料|Employer profile
雇主名称|Business or employer name
店铺、作坊或个人称呼|Shop, workshop or your name
联系人称呼|Contact name
所在区域|Local area
例如：苏州 · 姑苏区|For example: Gusu, Suzhou
资料保存在本机；提交岗位后进入审核流程演示。|Saved on this device. Submitted jobs enter a simulated review.
保存，进入雇主中心|Save & open employer hub
编辑资料|Edit profile
请填写雇主名称、联系人和所在区域。|Enter an employer name, contact name and local area.
成为雇主|Become an employer
雇主中心|Employer hub
返回雇主中心|Back to employer hub
返回找工作|Back to jobs
发布工作|Post a job
我的发布|Your job posts
岗位状态|Job status
全部|All
审核中|In review
已发布|Published
继续填写|Continue editing
查看岗位|View post
未命名工作|Untitled job
地点待填写|Location not added
这里还没有工作|No jobs here yet
发布进度|Posting progress
工作信息|Job details
预览提交|Review & submit
岗位预览|Job preview
领取与交回|Collection & return
带回家前，先确认材料领取、交回时间和验收方式。环境说明指现场情况。|Before taking work home, confirm material collection, return times and quality checks. Workplace conditions describe the on-site setting.
上手与工作环境|Getting started & surroundings
按自己的情况选，不确定可以先不选。以后随时能改。|Choose what works for you. You can skip any question and change it later.
先不选|Skip for now
您认识 26 个英文字母吗？|Can you recognize all 26 English letters?
只指认出 A–Z，不要求会说英语。|Recognizing A–Z only. You do not need to speak English.
认识|Yes, all 26
认不全，希望不用认字母|Not all; prefer no letters
英文字母|English letters
工作需要认出英文字母吗？|Does the job require recognizing English letters?
需要认英文字母|Reading English letters needed
不用认英文字母|No English letters needed
字母要求未说明|Letter requirements not specified
您能自己用手机扫码、录入吗？|Can you scan codes or enter information on a phone?
指上班时的扫码、填数量等操作，不是打电话。|For tasks such as scanning codes or entering quantities at work, beyond making calls.
可以自己操作|Yes, on my own
需要帮忙，希望不用操作|Prefer no phone tasks
手机操作|Phone tasks
工作需要独立用手机扫码或录入吗？|Must workers scan codes or enter data on a phone independently?
需要自己用手机操作|Independent phone use needed
不用自己用手机操作|No independent phone use needed
手机操作要求未说明|Phone requirements not specified
第一次做，希望有人当面教吗？|Would you like someone to show you how?
有人先示范，也能在做的时候回答问题。|Someone demonstrates the task and answers questions as you work.
希望有人教|Yes, show me how
不特别要求|No preference
现场带教|Hands-on guidance
有专人现场示范并答疑吗？|Is someone available to demonstrate tasks and answer questions?
有人当面教、可提问|Hands-on guidance available
没有专人带教|No dedicated trainer
带教安排未说明|Training support not specified
希望把活带回家做吗？|Would you prefer work you can take home?
如剪线头、手工装袋；具体能否带回家由岗位说明。|For example, trimming threads or packing by hand. Check each job for permission.
希望带回家做|Yes, take-home work
带回家做|Take-home work
材料和工作允许带回家完成吗？|Can workers take the materials home to complete the work?
可以带回家做|Can be done at home
需要到现场做|On-site work required
能否带回家做未说明|Take-home option not specified
希望工作地方安静一些吗？|Would you prefer a quieter workplace?
尽量避开持续的机器声或嘈杂人声。|Avoid ongoing machine noise or busy, noisy spaces.
希望安静一些|Yes, somewhere quieter
环境声音|Noise level
工作环境是否较安静？|Is the workplace relatively quiet?
环境较安静|Relatively quiet surroundings
有持续机器声或人声|Ongoing machine or crowd noise
环境声音未说明|Noise level not specified
连接邻里、书屋和手作坊的小路插画|A path connecting neighbours and local workplaces
邻里|Neighbors
机会|Local work
符合偏好：|Matches: 
需留意：|Please note: 
信息缺失：|Not specified: 
纺织手工|Sewing
农产加工|Food prep
餐饮帮工|Kitchen help
保洁家政|Cleaning
门店理货|Retail
包装分拣|Packing
虚构雇主|Example employer
计件|Piecework
计件无保底 · 工作时段|No guaranteed minimum · Shift: 
小时| hours
公里*| km*
已申请 · 查看|Awaiting reply
查看工作|View job
返回工作列表|Back to jobs
当日结束后结算（模拟）|Paid after the shift that day (demo)
返回演示台|Back to demo tools
说清楚这份工作|Describe the job
把工作条件讲明白|Explain the working conditions
求职者会看到什么？|Preview your job
· 企业审核已通过（模拟）|· Employer verified (simulated)
这里不会发布真实招聘。岗位提交后还需在 Demo 演示台模拟平台审核。|This is a demo listing. Submit it, then approve it in demo tools to make it visible.
工作名称|Job title
例如：服装剪线头|For example: Clothing thread trimming
具体做什么？|What will the worker do?
说明每天的实际任务，无需填写“适合老人”等笼统描述。|Describe the actual tasks, rather than saying “suitable for older people”.
工作类别|Job category
工作日期|Work date
开始时间|Start time
结束时间|End time
苏州示例工作地点|Example location in Suzhou
姑苏区 · 示例街道|Gusu · Example street
工钱怎么算？|How is pay calculated?
件|item
按次结算|Per shift
按合格数量计件|Per accepted unit
计件单位|Piecework unit
斤豆仁|500 g shelled beans
袋|bag
斤豆仁（净重 500 克）|500 g of shelled beans (net weight)
合格数量和返工如何确认？|How are accepted units and rework counted?
说明验收标准、计数或称重方式、返工怎样计酬。|Explain acceptance checks, counting or weighing, and payment for rework.
本演示的计件岗位均无保底，不将单价当成每次或每日收入。|Demo piecework has no guaranteed minimum. A unit rate is not shift or daily earnings.
示例通勤距离（公里）|Example distance (km)
每单位工钱（元）|Pay per unit (CNY)
每次报酬（元）|Pay per shift (CNY)
招聘人数|Workers needed
结算方式|Payment timing
怎么收钱|Payment method
例如：现金或微信转账；留空表示未说明|For example: cash or WeChat transfer. Leave blank if unknown.
这是一次临时工作|This is a one-off job
暂不确定的条件请保留“未说明”，求职者会看到这一提示。|Leave unknown conditions as “Not specified”. Workers will see this.
允许坐着完成工作吗？|Can the work be done seated?
需要上下楼梯吗？|Are stairs required?
有可用电梯吗？|Is a lift available?
需要辨认小字或精细操作吗？|Does it involve small print or fine detail?
未说明|Not specified
是|Yes
否|No
连续站立最长多久（分钟）|Longest time standing at once (minutes)
未说明；0 表示不需要|Leave blank if unknown; 0 means none
最大搬运重量（公斤）|Maximum lifting weight (kg)
是否安排休息？|Are breaks available?
有休息安排|Breaks available
没有休息安排|No breaks scheduled
休息如何安排？|What are the break arrangements?
例如：每小时休息 10 分钟|For example: a 10-minute break each hour
工作在室内还是室外？|Is the work indoors or outdoors?
室内|Indoors
室外|Outdoors
照明怎么样？|What is the lighting like?
例如：每个工位都有台灯|For example: a lamp at every workstation
其他必要工作条件|Other working conditions
例如：室外可能改期，需穿包脚鞋|For example: outdoor work may be rescheduled; closed shoes required
上一步|Back
保存草稿，填写工作条件 →|Save and add conditions
保存并预览岗位 →|Save and preview
工作条件|Working conditions
返回修改|Back to edit
确认提交平台审核|Submit for review
二维码生成失败，请刷新重试。|Could not create the QR code. Please refresh.
邀请朋友|Invite a friend
让朋友扫一扫，看看附近的工作。|Let a friend scan to explore local jobs.
的邀请|'s invitation
朋友邀请二维码|Friend invitation QR code
正在生成二维码…|Creating QR code…
打开微信或相机，扫描上方二维码|Open WeChat or your camera to scan the code
保存二维码|Save QR code
本机演示：手机扫码暂不能打开。上线后即可使用。|Local demo: this code will not open on a phone until the app is hosted online.
预览朋友看到的页面 →|Preview your friend's page
上午|Morning
下午|Afternoon
晚上|Evening
已提交申请|Awaiting reply
等待雇主确认|Awaiting employer confirmation
已接受（模拟）|Confirmed
周日|Sun
周一|Mon
周二|Tue
周三|Wed
周四|Thu
周五|Fri
周六|Sat
坐着工作|Seated work
允许坐着完成工作|Seated work allowed
需要站着工作|Standing required
连续站立|Standing at once
不需要连续站立|No continuous standing
搬运重量|Lifting weight
不需要搬运|No lifting required
楼梯|Stairs
需要上下楼梯|Stairs required
不需要爬楼梯|No stairs required
电梯|Lift
有可用电梯|Lift available
无电梯|No lift
小字与精细操作|Small print & fine detail
需要辨认小字或精细操作|Small print or fine detail required
无需频繁辨认小字|No frequent small-print reading
休息安排|Breaks
具体安排未说明|Details not specified
工作环境|Work environment
照明|Lighting
其他条件|Other conditions
计件报酬说明|Piecework pay
按合格数量结算 · 无保底|Paid for accepted units · No guaranteed minimum
算算工钱|Estimate your pay
单价|Unit rate 
试算数量（|Quantity to estimate (
请输入有效的非负数量|Enter a valid quantity of zero or more
仅供试算，不代表实际产量。单价待核实，无保底。|Calculation only, not expected output. Rate unverified; no guaranteed minimum.
什么时间，在哪里？|When and where?
怎样工作更适合您？|How would you like to work?
这只是您的偏好，不是健康检查。以后随时可以修改。|These are your preferences, not a health assessment. You can change them later.
请至少选择一天和一个时段。|Choose at least one day and one time of day.
每次最多工作|Maximum shift length
可以接受的距离|Preferred travel distance
公里以内| km or less
Demo 使用固定示例距离，不读取您的位置。|Distances are examples. The demo does not access your location.
一周里哪些天有空？|Which days work for you?
方便的时段|Preferred time of day
我也接受不固定的临时工作|I am also open to one-off jobs
希望可以坐着工作|I prefer seated work
可以坐着完成部分或全部工作|Some or all tasks can be done seated
希望尽量不爬楼梯|I prefer to avoid stairs
有电梯时，也会提示您确认通行路线|Even with a lift, check that the whole route is accessible
尽量不需要辨认小字|I prefer to avoid small print
包括阅读小标签或做精细操作|Including small labels and fine-detail tasks
希望有明确的休息安排|I prefer clearly stated breaks
固定或灵活休息都可以|Scheduled or flexible breaks are both fine
连续站立希望不超过|Maximum time standing at once
不连续站立|No continuous standing
搬运重量希望不超过|Maximum lifting weight
不搬运物品|No lifting
不完全符合偏好的工作仍然可以浏览和申请，选择始终在您手中。|You can still view and apply for other jobs. The choice is yours.
下一步：工作方式 →|Next: work preferences
保存偏好，看看工作 →|Save and browse jobs
全部工作|All jobs
操作没有完成，请重试。|That did not work. Please try again.
找工作|Find work
我的申请|Applications
工作偏好|Preferences
跳到主要内容|Skip to main content
演示版 · 岗位与报酬均为示例|Demo · All jobs and pay are examples
主要导航|Main navigation
从熟悉的人，走向新的可能|Familiar faces, new possibilities
示例城市|Example city
关闭提示|Dismiss message
正在准备您的演示…|Loading…
先从一份邀请开始|Start with an invitation
通过熟人或社区邀请加入后，就能浏览全部演示岗位。|Join through a friend or community invitation to explore the demo jobs.
查看两种邀请入口 →|View invitation options
熟悉的信任 · 新的机会|Connected by people you know
生活有自己的节奏，|Work nearby.
工作也可以。|At your pace.
从一份熟人的邀请开始，|Join through a friend or your community.
找到时间、距离和工作方式都合适的零工。|Find local work that fits your day.
从这里开始|Start here
是谁邀请您来的？|Who invited you?
选择一种演示邀请，亲自试一试。|Choose an example invitation to get started.
朋友或熟人邀请|From a friend
王阿姨想邀请您，一起看看附近的工作。|Ms. Wang has invited you to find work nearby.
查看熟人邀请|View invitation
社区工作人员邀请|From your community
由邻里桥社区服务站，陪您迈出第一步。|Your local community center can help you get started.
查看社区邀请|View invitation
仅通过熟人或授权社区邀请加入。以上邀请人与社区均为虚构演示。|Joining is by friend or authorised community invitation. All people and organisations shown are fictional.
返回邀请入口|Back to invitations
这份邀请暂时无法使用|This invitation is unavailable
链接可能不完整。请返回选择熟人或社区演示邀请。|The link may be incomplete. Choose a demo invitation to continue.
重新选择邀请|Choose another invitation
您已经加入了|You have already joined
当前演示用户为|Current demo user: 
。两种邀请方式拥有相同的求职权限。|. Both invitation types give the same access to jobs.
继续找工作|Browse jobs
要演示另一种注册，可在|To try another registration, use 
演示台|demo tools
确认重置本机 Demo。| to reset this local demo.
加入平台 · 1 / 2|Join · 1 / 2
加入平台|Join Senior Gigs
一份给您的邀请|An invitation for you
我们该怎么称呼您？|What should we call you?
社区陪您一起开始|Start with your community
熟人介绍，让第一步更熟悉。|A familiar introduction makes the first step easier.
“有空的时候，找一份合适的工作。|“Find work that fits your free time.
我们一起看看吧。”|Let's take a look together.”
虚构熟人|Example friend
虚构社区工作人员|Example community worker
加入后，您可以|Once you join, you can
浏览全部公开可申请的演示工作|Browse all available demo jobs
按自己的时间和工作条件寻找机会|Find work that fits your time and preferences
先看清工作要求，再决定是否申请|Read the requirements before deciding to apply
邀请不代表工作安全担保。正式产品需由平台独立审核岗位；此 Demo 不提供真实认证或审核。|An invitation is not a safety guarantee. Real jobs need independent review; this demo has no real verification.
接受邀请，开始登记 →|Accept invitation
邀请来自：|Invited by: 
 · 邻里桥社区| · Neighbourhood Bridge
您的称呼|Your preferred name
例如：林阿姨（可用化名）|For example: Auntie Lin (a nickname is fine)
无需身份证、手机号或健康资料。仅在此浏览器保存演示数据。|No ID, phone number or health information needed. Demo data stays in this browser.
我同意参加演示，知道岗位均为虚构。|I agree to try the demo and understand that all jobs are fictional.
如由亲友或社区人员协助，请先取得本人同意。|If helping someone, get their consent first.
继续 →|Continue
按您的节奏|Your preferences
您的工作偏好|Your work preferences
每次时长|Shift length
通勤距离|Travel distance
公里| km
分钟| minutes
公斤| kg
希望能坐着|Prefer seated work
尽量不爬楼梯|Prefer no stairs
调整我的偏好|Edit
工作列表|Job listings
搜索工作或地点|Search jobs or locations
工作排序|Sort jobs
符合偏好优先|Best match
距离由近到远|Nearest first
按次折算时薪优先|Highest hourly equivalent
计件工作的收入随数量变化，不参与时薪比较，列在按次工作之后。|Piecework earnings depend on output. They are listed after shift jobs and excluded from hourly comparisons.
找到|Found 
份工作| jobs
只看全部符合的|Match all preferences
这次没有找到相应工作|No matching jobs
试试其他关键词，或放宽筛选。您的偏好不会被改变。|Try other keywords or fewer filters. Your preferences will stay the same.
清除筛选，查看全部|Clear filters
* 距离为统一示例参考，不是从您的真实位置测算。所有日期、报酬和岗位均为演示数据。|* Distances are examples, not measured from your location. All dates, pay and jobs are demo data.
这份工作暂不可查看|This job is unavailable
岗位不存在，或尚未完成模拟平台审核。|This job does not exist or has not passed the simulated review.
返回工作详情|Back to job details
申请工作 · 最后确认|Apply · Final check
这份工作，您想试一试吗？|Would you like to apply?
提交只是表达申请意愿，还需要等待雇主确认。|Applying shows your interest. Please wait for the employer to confirm.
申请前再看一眼|Check before applying
· 预计招|· Openings: 
人| people
未说明的条件应在正式开始工作前向雇主确认。此 Demo 不实际联系雇主。|Confirm missing details with the employer before starting. This demo does not contact employers.
我已查看工作时间、报酬及条件，愿意提交模拟申请。|I have read the hours, pay and conditions and want to send a demo application.
确认提交模拟申请|Send demo application
申请进度|Application progress
您的申请已记录在此浏览器中。|Your application is saved in this browser.
提交申请不等于已经获得工作。|Applying does not mean you have the job.
查看我的申请|View my applications
继续看看其他工作 →|Explore other jobs
企业审核：模拟通过|Employer review: simulated approval
统一示例距离|Example distance: 
· 共|· Total: 
工作内容|What you will do
预计招聘|Openings: 
人 ·| people · 
临时工作|One-off job
固定安排|Regular work
实际工作条件|Working conditions
示例报酬 · 待核实|Example pay · Unverified
与您的偏好对照|Compared with your preferences
调整工作偏好|Edit preferences
尚未申请|Not applied
查看申请记录|View application
我想申请 →|Apply now
提交后，请等待确认。|After applying, wait for confirmation.
演示记录|Demo record
提交于|Sent on 
查看申请进度|View progress
还没有申请记录|No applications yet
先看看工作条件，遇到合适的再申请。|Read the conditions and apply when a job feels right.
去看看工作 →|Explore jobs
岗位已提交，正在等待模拟平台审核。|Job submitted for simulated review.
返回产品体验|Back to the app
Demo only · 课堂演示工具|Demo tools · Classroom use only
换一个角色，看看机制|Explore another role
这里的切换、审核和状态推进只用于展示，不是正式产品的注册入口或权限系统。|Role switching, reviews and status changes are demonstrations, not real registration or access controls.
熟人邀请流程|Friend invitation
王阿姨的邀请 → 本人同意 → 工作偏好|Auntie Wang's invitation → Consent → Preferences
社区邀请流程|Community invitation
社区工作人员协助 → 本人同意 → 同等权限|Community assistance → Consent → Equal access
求职者体验|Worker experience
需要先完成一条邀请注册流程|Complete an invitation registration first
雇主发布流程|Employer experience
已模拟审核的虚构企业 → 结构化条件 → 待审核|Example employer → Job conditions → Review
模拟平台审核|Simulate job review
只有审核后，岗位才会出现在求职列表中。|Only reviewed jobs appear in the listings.
待平台审核 ·|Awaiting review · 
检查提交的工作信息与条件|Check job details and conditions
模拟通过并发布|Simulate approval
目前没有待审核岗位。|No jobs awaiting review.
模拟雇主回复|Simulate employer response
申请提交后不会自动录用。在这里逐步推进演示状态。|Applications are not accepted automatically. Advance the demo status here.
模拟进入等待确认|Simulate awaiting confirmation
模拟雇主接受|Simulate acceptance
当前用户还没有提交申请。|This user has no applications yet.
从头演示|Start the demo again
清空本 Demo 的称呼、偏好、申请和新增岗位，恢复 20 条初始示例。不会影响其他网站。|Clear this demo's name, preferences, applications and added jobs. Restore the 20 examples. Other websites are not affected.
我确认清空本浏览器中的 Demo 记录|I confirm clearing the demo records in this browser
确认重置演示|Reset demo
没有找到这个页面|Page not found
回到首页|Back to home
手机主要导航|Mobile navigation
工钱怎么结|How you get paid
怎么算|How pay is calculated
合格数量|Accepted quantity
，无保底| · No guaranteed minimum
完成约定班次|Complete the agreed shift
次|shift
什么时候结|When you are paid
未说明，请先问雇主|Not specified. Ask the employer first.
谁来付|Who pays
雇主直接支付，平台不代收|The employer pays you directly, not through this app
收工时一起核对合格数量和金额，再确认到账。|Check the accepted quantity and amount together, then confirm payment was received.
收工时一起核对班次和金额，再确认到账。|Check the completed shift and amount together, then confirm payment was received.
结算为演示约定，不会实际转账；返工、扣款或未到账，先向雇主核对。|Example terms only; no real transfer. Check rework, deductions or missing payment with the employer.
打开菜单|Open menu
菜单|Menu
关闭菜单|Close menu
设置|Settings
更大字体|Larger text
语言|Language
关于我们|About us
使用教程|How to use
我是社区|For community organizations
希望不用认英文字母|No English letters required
希望不用手机扫码、录入|No phone scanning or data entry
希望有人当面教|Someone to show me how
希望能带回家做|Work I can take home
希望工作环境安静|A quiet workplace
查看完整工作条件|View all working conditions
Senior Gigs 帮助您通过熟人和社区，寻找合适的零工。|Senior Gigs helps you find suitable local jobs through friends and your community.
课堂演示：人物、企业、岗位与报酬均为虚构。邀请不代表工作安全担保。|Classroom demo: all people, employers, jobs and pay are fictional. Invitations are not safety guarantees.
隐私说明|Privacy
称呼、偏好和申请仅保存在此浏览器。|Your name, preferences and applications stay in this browser.
演示工具|Demo tools
邻里桥社区服务站|Neighbourhood Bridge
陈老师|Ms Chen
王阿姨|Auntie Wang
锦邻纺织作坊|Jinlin Textiles
邻间生活店|Neighbourhood Store
一页书屋|One Page Bookshop
禾里活动社|Heli Events
青禾配送站|Qinghe Distribution
禾邻餐饮服务|Helin Catering
巷邻保洁服务|Xianglin Cleaning
湖畔农产工坊|Lakeside Farm Workshop
巷口净菜坊|Lane-end Vegetable Prep
每小时休息 10 分钟，可喝水、如厕|10-minute break each hour, with water and toilet access
窗边自然光，配有顶灯|Daylight by the window and overhead lights
提供现场操作说明，无需自备工具|On-site instructions and tools provided
当日结束并核对后结清（示例）|After the shift and final check, on the same day (example)
现金或微信转账，开工前双方选定（示例）|Cash or WeChat transfer, agreed before starting (example)
菜场毛豆剥壳|Shelling edamame
姑苏区 · 葑门街道示例净菜点|Gusu · Example prep station in Fengmen
坐在操作台前手工剥毛豆，挑出坏豆，将豆仁和豆荚分开放。按合格净豆仁的重量计酬，不按带荚毛豆重量计酬。|Shell edamame at a seated workstation. Remove bad beans and separate shells. Pay is based on accepted shelled beans, not whole pods.
需反复用手指剥开豆荚；工作前洗手，保持台面整洁。原料和工具由示例净菜点提供。|Repeated finger work. Wash hands and keep the worktop clean. Materials and tools are provided.
每斤按 500 克合格净豆仁计算；去除豆荚和坏豆，不按带荚原料重量计价。结束时双方当面确认重量，无保底收入。|One jin means 500 g of accepted shelled beans. Exclude pods and bad beans. Both parties check the net weight together at the end. No guaranteed minimum.
社区小店商品整理|Organising a local shop
姑苏区 · 平江街道|Gusu · Pingjiang
整理日用品、核对货架位置，补充低层货架。无需收银或推销。|Organise household goods, check shelf positions and restock low shelves. No cashier or sales duties.
每 90 分钟休息 15 分钟|15-minute break every 90 minutes
家纺布料折叠装袋|Folding and bagging textiles
吴江区 · 盛泽镇示例加工点|Wujiang · Example workshop in Shengze
把已裁好的枕套面料按样板折叠，数好数量后装袋，再将成袋布料放到周转筐。不操作缝纫机。|Fold cut pillowcase fabric to a sample, count and bag it, then place bags in baskets. No sewing-machine operation.
车间顶灯和工作台补光灯|Overhead lights and workstation lamps
需双手反复抚平、折叠布料；同一车间有缝纫机声音。工作台在二楼，需确认电梯通行路线。|Repeated smoothing and folding with both hands. Sewing-machine noise nearby. Second-floor workspace; confirm the lift route.
服装剪线头|Trimming loose threads
吴中区 · 甪直镇示例服装作坊|Wuzhong · Example clothing workshop in Luzhi
检查已缝好的衣服，用小剪刀剪去多余线头，再按尺码放好。现场先示范一件，按双方确认合格的衣服件数计酬。|Inspect sewn clothing, trim loose threads with small scissors and sort by size. A sample is demonstrated first. Pay is for garments both parties accept.
每个工位配有台灯，需辨认细线|Lamp at each workstation; fine threads must be visible
需反复握持小剪刀、翻看衣物及辨认细线；同室有机器声音。剪刀与周转筐由作坊提供。|Repeated scissor use, garment handling and close inspection. Machine noise nearby. Scissors and baskets provided.
按事先示范的样衣标准检查线头、确认衣料无剪伤。返工中的衣服暂不计数，通过后再计入；结束时双方核对合格件数，无保底收入。|Check threads and fabric damage against the sample. Rework is counted only after acceptance, once per garment. Both parties check the final accepted count. No guaranteed minimum.
超市晚间货架整理|Evening shelf restocking
吴中区 · 长桥街道|Wuzhong · Changqiao
按清单补充货架，搬运成箱饮品，整理空包装箱。|Restock from a list, move drink cartons and tidy empty boxes.
中途休息 15 分钟|One 15-minute break during the shift
室内均匀照明|Even indoor lighting
仓库包裹分拣|Parcel sorting
相城区 · 元和街道|Xiangcheng · Yuanhe
将到站包裹搬到指定区域，核对运单，再按路线分组。|Move parcels to designated areas, check labels and sort by delivery route.
午间休息 30 分钟|30-minute lunch break
需穿包脚防滑鞋，现场有推车往来|Closed non-slip shoes required; moving trolleys on site
手剥鸡头米（秋季）|Shelling gorgon seeds (autumn)
吴中区 · 甪直示例加工点|Wuzhong · Example workshop in Luzhi
按样品剥去鸡头米外壳，挑出破损米粒。秋季样例，不代表现在有岗。|Shell gorgon seeds to the sample standard and remove damaged kernels. Autumn example, not a current vacancy.
需要熟练使用指套或小钳，重复用力；工钱为按次演示假设，实际常按斤结算。|Requires skilled, repeated use of finger guards or small pliers. Shift pay is a demo assumption; actual work is often paid by weight.
碧螺春鲜叶挑拣（春季）|Tea leaf sorting (spring)
吴中区 · 东山示例茶坊|Wuzhong · Example tea workshop in Dongshan
从鲜叶中挑出老叶、梗和杂质，按样品分开。仅演示春茶季工作。|Remove older leaves, stalks and debris, sorting to a sample. Spring tea-season example only.
需辨认细小芽叶、长时间重复手部操作；实际计价及验收标准另行确认。|Close inspection of small buds and repeated hand work. Confirm actual rates and acceptance rules separately.
蔬菜分级挑拣|Sorting vegetables
相城区 · 望亭示例蔬菜点|Xiangcheng · Example vegetable station in Wangting
挑出破损蔬菜，按大小分级，装入周转筐。|Remove damaged vegetables, sort by size and place in baskets.
遮棚下自然光|Daylight under a canopy
需弯腰、接触泥水，地面可能湿滑。|Bending and contact with muddy water; floors may be slippery.
服装外观检查|Inspecting clothing
常熟市 · 莫城示例服装点|Changshu · Example clothing workshop in Mocheng
翻看衣服，检查污渍、破洞和缝线，按结果分开放。|Inspect garments for stains, holes and stitching, then sort by result.
先学习合格样品；反复翻衣，需近距离辨认细节。|Learn the sample standard first. Repeated garment handling and close inspection.
服装手工锁边|Hand-sewing hems
常熟市 · 古里示例作坊|Changshu · Example workshop in Guli
按样品手工锁边、收针，不使用电动缝纫机。|Finish edges and secure stitches by hand to a sample. No powered sewing machine.
需要基本针线经验，先试做验收；小心针具刺伤，按次金额仅为演示。|Basic sewing experience and an accepted trial required. Take care with needles. Shift pay is an example only.
餐厅洗碗|Restaurant dishwashing
姑苏区 · 双塔示例餐厅|Gusu · Example restaurant in Shuangta
清洗餐具，分类放入消毒设备，擦净洗碗台。|Wash dishes, load the sanitiser and clean the washing area.
高峰后轮休 15 分钟|Staggered 15-minute break after the rush
接触洗涤剂和热水，地面湿滑；提供防滑鞋与手套。|Detergent, hot water and slippery floors. Non-slip shoes and gloves provided.
食堂择菜洗菜|Preparing canteen vegetables
工业园区 · 唯亭示例食堂|Industrial Park · Example canteen in Weiting
摘去坏叶、洗净食材并分筐，不操作切菜机。|Remove bad leaves, wash ingredients and sort into baskets. No cutting-machine operation.
反复摘洗，接触冷水；食品接触岗位所需证明和培训由雇主事前说明。|Repeated washing and contact with cold water. Employer must explain food-handling documents and training before work.
食堂打餐|Serving canteen meals
吴中区 · 长桥示例食堂|Wuzhong · Example canteen in Changqiao
按份量给餐盘打菜，补充餐具，结束后擦台面。|Portion meals onto trays, restock utensils and wipe counters afterwards.
用餐高峰后休息 15 分钟|15-minute break after the meal rush
需连续站立、与顾客交流，注意热菜烫伤；上岗证明要求事前确认。|Continuous standing and customer interaction. Take care with hot food. Confirm required documents in advance.
宴席传菜|Serving at banquets
姑苏区 · 平江示例饭店|Gusu · Example restaurant in Pingjiang
按桌号传菜、撤空盘，不搬餐桌和整箱饮料。|Deliver dishes by table number and clear plates. No moving tables or full drink cartons.
开席前和散席后轮休|Staggered breaks before and after service
需要认桌号、端稳托盘，现场忙碌且可能有热汤。|Read table numbers and carry trays steadily. Busy setting with possible hot soup.
办公室保洁|Office cleaning
工业园区 · 湖西示例办公楼|Industrial Park · Example office in Huxi
清扫地面、擦拭桌面、收垃圾；不擦高处玻璃。|Sweep floors, wipe desks and empty bins. No high-window cleaning.
工具重量、连续站立和休息安排尚待确认。|Tool weights, continuous standing and breaks are not yet confirmed.
小区楼道清扫|Residential stairwell cleaning
常熟市 · 虞山示例小区|Changshu · Example residence in Yushan
清扫楼梯和楼栋入口，清理落叶与小件垃圾。|Clean stairs and entrances, removing leaves and small litter.
需多次上下楼、弯腰，不包含高空清洁或大件清运。|Repeated stair use and bending. No high-level cleaning or bulky waste removal.
客房整理|Guest-room housekeeping
姑苏区 · 观前示例客栈|Gusu · Example guesthouse in Guanqian
更换床品、清洁浴室、补充用品，按检查表交接。|Change bedding, clean bathrooms and restock supplies. Hand over using a checklist.
需要弯腰铺床、搬布草，电梯及实际房量事前确认。|Bending to make beds and moving linen. Confirm lift access and room count beforehand.
家庭钟点保洁|Home cleaning
姑苏区 · 金阊示例住户|Gusu · Example home in Jinchang
按约定范围擦台面、拖地、整理厨房，不含高处擦窗。|Wipe surfaces, mop floors and tidy the kitchen within the agreed scope. No high-window cleaning.
入户前确认服务范围和联系人；不含照护、用药或专业家电拆洗。|Confirm scope and contact before entering. Excludes care, medication and specialist appliance cleaning.
文具组装装袋|Assembling and bagging stationery
常熟市 · 东南示例加工点|Changshu · Example workshop in Dongnan
按样品装配笔杆与笔帽，检查后按数量装袋。|Assemble pen barrels and caps to a sample, inspect and bag by count.
需数数、重复手部操作；材料现场提供，不收押金。真实订单可能按件、月结。|Counting and repeated hand work. Materials provided on site, no deposit. Real orders may use piece rates and monthly payment.
（计件）| (piecework)
在您选择的空闲时段|Within your available time
日期或时段不在您的选择内|Outside your selected days or times
可以坐着工作|Seated work possible
能否坐着：未说明|Seated work: not specified
无需连续站立|No continuous standing
连续站立时长：未说明|Standing duration: not specified
搬运重量：未说明|Lifting weight: not specified
有楼梯、有电梯，请确认是否全程可避开楼梯|Stairs and a lift: confirm a fully step-free route
需要爬楼梯|Stairs required
楼梯要求：未说明|Stair access: not specified
小字或精细操作：未说明|Small print or fine detail: not specified
有明确休息安排|Breaks clearly stated
休息安排：未说明|Breaks: not specified
浏览器未能保存。当前仍可体验，但刷新后可能丢失本次更改。|Your browser could not save changes. You can continue, but changes may be lost on refresh.
请先通过熟人或社区邀请完成登记。|Please register through a friend or community invitation first.
未能读取已保存的演示，已使用初始示例。您可以在 Demo 中重置。|Saved demo data could not be read. Initial examples are shown. You can reset in demo tools.
邀请无效，请返回并选择一个演示邀请。|Invalid invitation. Please choose a demo invitation.
请在本人知情同意后继续。|Please continue only with the person's informed consent.
请填写 1–24 字的称呼，可使用化名。|Enter a name of 1–24 characters. A nickname is fine.
当前已有演示用户。请在 Demo 页面重置后演示另一种注册。|A demo user already exists. Reset in demo tools to try another registration.
请检查工作偏好的填写内容。|Please check your work preferences.
请先确认申请意愿。|Please confirm that you want to apply.
此岗位暂不可申请。|This job is not accepting applications.
找不到这条申请。|Application not found.
仅模拟审核通过的雇主可以发布。|Only simulated verified employers can post.
请完整填写岗位信息，并确认结束时间晚于开始时间。|Complete the job details and make sure the end time is after the start.
岗位条件格式不正确。|Invalid working conditions.
已提交的岗位不能覆盖为草稿。|A submitted job cannot be overwritten as a draft.
请先保存并预览岗位草稿。|Save and preview the draft first.
只能审核待平台审核的岗位。|Only jobs awaiting review can be approved.
苏州|Suzhou
我的资料|My profile
登记后 · 简单介绍自己|After joining · A little about you
简单填几项，也可以以后再填。|Add a few details, or do this later.
我的照片|My photo
换一张照片|Change photo
添加照片（选填）|Add photo (optional)
移除照片|Remove photo
普通生活照即可，不需要证件照。|An everyday photo is fine. No ID photo needed.
正在处理照片…|Preparing your photo…
请选择 8MB 以内的 JPG、PNG 或 WebP 照片。|Choose a JPG, PNG or WebP photo under 8 MB.
这张照片无法读取，请换一张。|This photo could not be read. Please choose another.
年龄（必填）|Age (required)
请选择|Please select
请填写年龄并选择性别。|Please enter your age and select your gender.
健康证|Health certificate
健康证（餐饮用）|Health certificate (food service)
保安员证（保安工作）|Security guard certificate
常用证件（选填）|Common documents (optional)
有且在有效期内再勾选，不用上传。|Select valid documents you hold. No upload needed.
年龄和性别必填，其他可以不填。|Age and gender are required. Everything else is optional.
如：焊工证、叉车证、安全员证；缝纫、修理|Welding, forklift or safety certificates; sewing or repairs
例如：62|For example: 62
性别（必填）|Gender (required)
不填写|Prefer not to say
女|Female
男|Male
其他|Other
做过什么工作（选填）|Past work (optional)
如：做过纺织、保洁、餐饮、开车。没有经验也可以。|For example: textiles, cleaning, catering or driving. No experience is fine, too.
已有证书（选填）|Certificates you hold (optional)
有就选，没有也可以。暂时不用上传证件。|Select any you hold. None is fine. No document upload needed.
驾驶证|Driving licence
保安员证|Security guard certificate
电工证|Electrician certificate
焊工证|Welder certificate
叉车操作证|Forklift operator certificate
安全员证|Safety officer certificate
其他证书或手艺（选填）|Other certificates or skills (optional)
如：厨师、缝纫、修理经验|For example: cooking, sewing or repair experience
资料仅保存在此浏览器，不会发送给雇主；年龄和性别不参与岗位匹配。|Your profile stays in this browser and is not sent to employers. Age and gender are not used for job matching.
以后再填|Do this later
保存，继续选工作偏好|Save and continue
保存资料|Save profile
请检查年龄、照片和个人资料的填写内容。|Please check your age, photo and profile details.
雇主渠道|For employers
我要找人帮忙|Find someone to help
发布零工，把工钱和要求说清楚。|Post local work with clear pay and requirements.
企业验证：模拟通过。正式入驻和审核尚未接入。|Employer verification is simulated. Real registration and review are not connected yet.
继续填写草稿|Continue draft
发布一份工作|Post a job
我的岗位（演示）|My jobs (demo)
草稿|Draft
待审核|Awaiting review
已发布（模拟）|Published (simulated)
岗位提交后需审核；处理申请请使用演示工具。|Submitted jobs need review. Use demo tools to simulate application responses.
打开演示工具|Open demo tools
我是雇主，想找人帮忙|Looking for help?
进入雇主渠道|For employers
我是雇主|For employers
返回雇主渠道|Back to employer home
到岗提醒|Your work reminder
已通过 · 模拟|Confirmed · Demo
工作时段已过|Scheduled time has passed
已到开工时间|Your shift has started
到场|arrival
工作时段|Shift:
北京时间|China time (UTC+8)
去哪里|Where to go
做什么|What to do
具体门牌和集合点待雇主确认|Confirm the exact address and meeting point with the employer
出发前确认|Before you leave
其他条件未说明，请先问雇主。|Other conditions are not specified. Ask the employer first.
确认集合点、现场联系人和携带物品。|Confirm the meeting point, on-site contact and what to bring.
查看路线|View directions
查看到岗详情|View arrival details
站内提醒 · 演示工作，请勿实际前往；尚未发送手机通知。|In-app reminder · Demo only, do not travel here. No phone notification has been sent.
路线预览|Directions preview
关闭路线预览|Close directions preview
导航效果演示 · 非真实地图|Navigation demo · Not a real map
出行方式|Travel mode
步行|Walking
公交|Transit
驾车|Driving
出发地|From
我的位置（尚未定位）|My location (not accessed)
目的地|To
已选择步行，实际路线和耗时待接入地图。|Walking selected. Real routes and journey times need a map integration.
已选择公交，车次和换乘待接入地图。|Transit selected. Services and transfers need a map integration.
已选择驾车，实际路线和路况待接入地图。|Driving selected. Real routes and traffic need a map integration.
当前没有真实地址或定位，不会打开外部地图。|No real address or location is available. This preview does not open an external map.
返回到岗提醒|Back to your reminder
已确认的工作|Confirmed work
雇主已接受模拟申请，请查看到岗安排。|The employer has accepted your demo application. Check your arrival details below.
已通过的工作，请查看到岗提醒。|Check arrival details for your confirmed jobs.
`;
export const english: Record<string, string> = Object.fromEntries(
  pairs
    .trim()
    .split("\n")
    .map((line) => {
      const i = line.indexOf("|");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
const patterns: [RegExp, (...matches: string[]) => string][] = [
  [/^您好，(.*)$/, (_, name) => `Hello, ${name}`],
  [
    /^(.*) 邀请您加入$/,
    (_, name) => `${english[name] ?? name} invites you to join`,
  ],
  [/^我的工作偏好 · (\d) \/ 2$/, (_, step) => `Work preferences · ${step} / 2`],
  [/^雇主发布 Demo · (\d) \/ 3$/, (_, step) => `Post a demo job · ${step} / 3`],
  [/^每次 ([\d.]+) 小时$/, (_, n) => `${n} hours per shift`],
  [
    /^时长 ([\d.]+) 小时，超过 ([\d.]+) 小时偏好$/,
    (_, n, max) => `${n}-hour shift exceeds your ${max}-hour preference`,
  ],
  [
    /^示例距离 ([\d.]+) 公里(，较远)?$/,
    (_, n, far) => `Distance: ${n} km${far ? " · Further than preferred" : ""}`,
  ],
  [
    /^连续站立不超过 ([\d.]+) 分钟$/,
    (_, n) => `Standing: up to ${n} minutes at once`,
  ],
  [/^连续站立 ([\d.]+) 分钟$/, (_, n) => `Standing: ${n} minutes at once`],
  [/^搬运不超过 ([\d.]+) 公斤$/, (_, n) => `Lifting: up to ${n} kg`],
  [/^需搬运最多 ([\d.]+) 公斤$/, (_, n) => `Lifting required: up to ${n} kg`],
  [/^每次最长 ([\d.]+) 分钟$/, (_, n) => `Up to ${n} minutes at once`],
  [/^最大 ([\d.]+) 公斤$/, (_, n) => `Up to ${n} kg`],
  [/^([\d.]+) 小时$/, (_, n) => `${n} hours`],
  [/^([\d.]+) 分钟$/, (_, n) => `${n} minutes`],
  [/^([\d.]+) 公斤$/, (_, n) => `${n} kg`],
  [
    /^(\d+)月(\d+)日$/,
    (_, m, d) =>
      `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1]} ${d}`,
  ],
  [/^(.*) · 演示岗位$/, (_, category) => `${english[category] ?? category}`],
  [/^继续 (.*) 的演示$/, (_, name) => `Continue as ${name}`],
  [
    /^(.*) · (.*) 协助邀请$/,
    (_, org, name) =>
      `${english[org] ?? org} · Invitation assisted by ${english[name] ?? name}`,
  ],
  [
    /^¥([\d.]+) \/ (.*?)(（计件）)?$/,
    (_, n, unit, piece) =>
      `¥${n} / ${english[unit] ?? unit}${piece ? " (piecework)" : ""}`,
  ],
];
export function translate(value: string, language: Language): string {
  const clean = productCopy[value.trim()];
  if (clean) return clean[language === "zh" ? 0 : 1];
  if (language === "zh") return plainChinese(value);
  const direct = english[value.trim()];
  if (direct !== undefined) return direct;
  for (const [pattern, render] of patterns) {
    const match = value.match(pattern);
    if (match) return render(...match);
  }
  return value;
}
